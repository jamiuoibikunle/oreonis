#include "crawler.h"

#include <drogon/HttpAppFramework.h>
#include <drogon/HttpClient.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpTypes.h>
#include <drogon/drogon.h>
#include <drogon/orm/DbClient.h>
#include <drogon/utils/Utilities.h>
#include <drogon/utils/coroutine.h>
#include <fmt/format.h>
#include <spdlog/common.h>
#include <spdlog/spdlog.h>

#include <cstdlib>
#include <functional>
#include <nlohmann/json.hpp>
#include <pugixml.hpp>
#include <ranges>
#include <string>
#include <string_view>
#include <vector>

#include "repository.h"
#include "utils.h"

using json = nlohmann::json;

using ToolFn = std::function<json(const json &args)>;

drogon::Task<json> Crawler::getSiteLinks(std::string url, std::string path, json &links) {
    spdlog::debug("Getting site links for {}{}", url, path);

    Utils utils;

    auto client = drogon::HttpClient::newHttpClient(url, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    request->setMethod(drogon::HttpMethod::Get);
    request->setPath(path);
    request->addHeader("User-Agent", "Phoenix/0.1");
    request->addHeader("Accept", "*/*");

    auto response = co_await client->sendRequestCoro(request);
    auto status = static_cast<int>(response->statusCode());

    if (status >= 300 && status < 400) {
        auto location = response->getHeader("Location");
        auto parsed = utils.parseLink(location);

        spdlog::debug("Following redirect - {}{} has moved to {}", url, path, location);

        auto _ = co_await getSiteLinks(parsed.first, parsed.second, links);
        co_return links;
    }

    if (status == 200) {
        auto body = response->body();

        pugi::xml_document doc;
        pugi::xml_parse_result result = doc.load_buffer(body.data(), body.size());

        if (!result) {
            spdlog::error("XML parsing error for {}{}: {}", url, path, result.description());
            co_return links;
        }

        std::vector<drogon::Task<json>> tasks;

        for (const pugi::xpath_node node : doc.select_nodes("//sitemapindex/sitemap/loc")) {
            std::string loc = node.node().child_value();

            auto parsed = utils.parseLink(loc);

            tasks.push_back(std::move(getSiteLinks(parsed.first, parsed.second, links)));
        }

        co_await drogon::when_all(std::move(tasks));

        for (const pugi::xpath_node node : doc.select_nodes("//urlset/url/loc")) {
            std::string loc = node.node().child_value();

            std::string lastmod = node.node().parent().child("lastmod").child_value();
            std::string image = node.node().parent().child("image:image").child("image:loc").child_value();

            json link = {{"loc", loc}, {"lastmod", lastmod}, {"image", image}};

            links.push_back(link);
        }
    }

    co_return links;
}

drogon::Task<json> Crawler::getSiteLinks(std::string url) {
    json links = json::array();

    auto paths = {"/sitemap.xml",
                  "/sitemap.xml.gz",
                  "/sitemap-index.xml",
                  "/sitemap_index.xml",
                  "/sitemap",
                  "/discover/sitemap_index.xml",
                  "/sitemap-category-en.xml",
                  "/sitemap-directory-en.xml",
                  "/sitemap-listings-index-en.xml"};

    std::vector<drogon::Task<json>> tasks;

    for (const auto &path : paths) {
        tasks.push_back(getSiteLinks(url, path, links));
    }

    co_await drogon::when_all(std::move(tasks));

    co_return links;
}

drogon::Task<> Crawler::batchInsertURLS(json links, std::shared_ptr<drogon::orm::DbClient> &conn) {
    auto transaction = co_await conn->newTransactionCoro();

    for (const auto &link : links) {
        auto url = link.at("loc").get<std::string>();
        auto lastmod = link.at("lastmod").get<std::string>();
        auto image = link.at("image").get<std::string>();

        auto hash = drogon::utils::getMd5(url);

        co_await transaction->execSqlCoro(repo::insert::url, hash, url, lastmod, image);
    }
}

drogon::Task<> Crawler::processURL(std::string url) {
    json data;

    Utils utils;

    auto domain = utils.parseLink(url).first;

    auto client = drogon::HttpClient::newHttpClient(url, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    request->setMethod(drogon::HttpMethod::Get);
    request->setPath("/robots.txt");
    request->addHeader("User-Agent", "Phoenix/0.1");
    request->addHeader("Accept", "*/*");

    auto response = co_await client->sendRequestCoro(request);
    auto status = static_cast<int>(response->statusCode());

    if (status >= 300 && status < 400) {
        auto location = response->getHeader("Location");
        co_return co_await processURL(location);
    }

    for (const auto &&line : std::views::split(response->body(), '\n')) {
        auto line_str = std::string(std::string(line.begin(), line.end()));

        auto pos = line_str.find(": ");

        if (pos == std::string::npos) continue;

        auto key = line_str.substr(0, pos);
        auto value = line_str.substr(pos + 2);

        data[key].push_back(value);
    }

    auto dbClient = drogon::app().getDbClient("default");

    auto transaction = co_await dbClient->newTransactionCoro();

    for (auto &&sitemap : data.at("Sitemap")) {
        auto source = fmt::format("{}/robots.txt", url);

        co_await transaction->execSqlCoro(repo::insert::sitemap, sitemap.get<std::string>(), domain, "robots");
    }

    for (auto &&agent : data.value("User-agent", json::array())) {
        auto result = co_await transaction->execSqlCoro(repo::insert::robotsPolicy, domain, url, agent.get<std::string>());
        auto id = result.at(0).at("id").as<int>();

        for (auto &&rule : data.value("Disallow", json::array())) {
            auto _ = co_await transaction->execSqlCoro(repo::insert::robotsRule, id, "disallow", rule.get<std::string>());
        }

        for (auto &&rule : data.value("Allow", json::array())) {
            auto _ = co_await transaction->execSqlCoro(repo::insert::robotsRule, id, "allow", rule.get<std::string>());
        }
    }

    co_return;
}

drogon::Task<> Crawler::run() {
    auto conn = drogon::app().getDbClient("default");

    std::vector<drogon::Task<>> tasks;

    auto links = {"https://jobberman.com", "https://micro1.ai"};

    for (auto &&link : links) {
        tasks.push_back(processURL(link));
    }

    co_await drogon::when_all(std::move(tasks));

    co_return;
}
