#include "crawler.h"

#include <drogon/HttpAppFramework.h>
#include <drogon/HttpClient.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpTypes.h>
#include <drogon/drogon.h>
#include <drogon/orm/DbClient.h>
#include <drogon/orm/Result.h>
#include <drogon/utils/Utilities.h>
#include <drogon/utils/coroutine.h>
#include <fmt/format.h>
#include <gumbo.h>
#include <spdlog/common.h>
#include <spdlog/spdlog.h>
#include <trantor/utils/Utilities.h>

#include <algorithm>
#include <cstddef>
#include <cstdlib>
#include <nlohmann/json.hpp>
#include <pugixml.hpp>
#include <ranges>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

#include "repository.h"
#include "utils.h"

using json = nlohmann::json;

auto sitemap_paths = {"/sitemap.xml",
                      "/sitemap.xml.gz",
                      "/sitemap-index.xml",
                      "/sitemap_index.xml",
                      "/sitemap",
                      "/discover/sitemap_index.xml",
                      "/sitemap-category-en.xml",
                      "/sitemap-directory-en.xml",
                      "/sitemap-listings-index-en.xml"};

Utils utils;

void walkNodes(GumboNode *node, std::vector<std::string> &discovered_links) {
    if (node->type != GUMBO_NODE_ELEMENT) return;

    GumboAttribute *href;
    if (node->v.element.tag == GUMBO_TAG_A && (href = gumbo_get_attribute(&node->v.element.attributes, "href"))) {
        discovered_links.push_back(href->value);
    }

    GumboVector *children = &node->v.element.children;
    for (auto i = 0; i < children->length; ++i) {
        walkNodes(static_cast<GumboNode *>(children->data[i]), discovered_links);
    }
}

drogon::Task<> Crawler::discoverLinks(std::string url) {
    spdlog::debug("Processing {}", url);

    auto client = drogon::HttpClient::newHttpClient(url, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    auto path = utils.parseLink(url).second;

    request->setPath(path);
    request->setMethod(drogon::HttpMethod::Get);
    request->addHeader("User-Agent", "Phoenix/0.1");
    request->addHeader("Allow", "*/*");

    auto response = co_await client->sendRequestCoro(request);
    auto status = static_cast<int>(response->statusCode());

    if (status >= 300 && status < 400) {
        auto location = response->getHeader("Location");
        co_return co_await discoverLinks(location);
    }

    if (status == 200) {
        pugi::xml_document doc;
        pugi::xml_parse_result result = doc.load_buffer(response->body().data(), response->body().size());

        if (!result) {
            co_return spdlog::error("XML parsing error for {}{}: {}", url, path, result.description());
        }

        auto transaction = co_await drogon::app().getDbClient()->newTransactionCoro();

        for (const pugi::xpath_node node : doc.select_nodes("//urlset/url/loc")) {
            std::string loc = node.node().child_value();
            std::string lastmod = node.node().parent().child("lastmod").child_value();

            auto id = drogon::utils::getMd5(loc);
            auto domain = loc;
            utils.getDomain(domain);

            co_await transaction->execSqlCoro(repo::insert::url, id, loc, "discovered", domain, url, lastmod);
        }
    }

    co_return;
}

drogon::Task<> Crawler::discoverSitemaps(std::string url, std::string source, std::string lastmod) {
    auto parsed = utils.parseLink(url);

    auto client = drogon::HttpClient::newHttpClient(parsed.first, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    request->setMethod(drogon::HttpMethod::Get);
    request->setPath(parsed.second);
    request->addHeader("User-Agent", "Phoenix/0.1");
    request->addHeader("Accept", "*/*");

    auto response = co_await client->sendRequestCoro(request);
    auto status = static_cast<int>(response->statusCode());

    if (status >= 300 && status < 400) {
        auto location = response->getHeader("Location");
        co_return co_await discoverSitemaps(location, source, lastmod);
    }

    if (status == 200) {
        auto client = drogon::app().getDbClient();

        std::string domain = url;
        utils.getDomain(domain);

        co_await client->execSqlCoro(repo::insert::sitemap, url, domain, source, lastmod);

        pugi::xml_document doc;
        pugi::xml_parse_result result = doc.load_buffer(response->body().data(), response->body().size());

        if (!result) {
            co_return spdlog::error("XML parsing error for {}{}: {}", url, parsed.second, result.description());
        }

        std::vector<drogon::Task<>> tasks;

        for (const pugi::xpath_node node : doc.select_nodes("//sitemapindex/sitemap/loc")) {
            std::string loc = node.node().child_value();
            std::string lastmod = node.node().parent().child("lastmod").child_value();
            tasks.push_back(std::move(discoverSitemaps(loc, "script", lastmod)));
        }

        co_return co_await drogon::when_all(std::move(tasks));
    }

    co_return;
}

drogon::Task<> Crawler::processLink(std::string url) {
    spdlog::info(url);

    co_return;
}

drogon::Task<> Crawler::processSitemap(std::string url) {
    auto parsed = utils.parseLink(url);

    auto client = drogon::HttpClient::newHttpClient(parsed.first, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    request->setMethod(drogon::HttpMethod::Get);
    request->setPath(parsed.second);
    request->addHeader("User-Agent", "Phoenix/0.1");
    request->addHeader("Accept", "*/*");

    auto response = co_await client->sendRequestCoro(request);
    auto status = static_cast<int>(response->statusCode());

    if (status >= 300 && status < 400) {
        auto location = response->getHeader("Location");
        co_return co_await processSitemap(location);
    }

    if (status == 200) {
        pugi::xml_document doc;
        pugi::xml_parse_result result = doc.load_buffer(response->body().data(), response->body().size());

        if (!result) {
            co_return spdlog::error("XML parsing error for {}: {}", url, result.description());
        }

        std::vector<drogon::Task<>> tasks;

        constexpr size_t max_concurrent_tasks = 10;

        for (const pugi::xpath_node node : doc.select_nodes("//urlset/url/loc")) {
            std::string loc = node.node().child_value();
            tasks.push_back(processLink(loc));

            if (tasks.size() >= max_concurrent_tasks) {
                co_await drogon::when_all(std::move(tasks));
                tasks.clear();
            }
        }

        if (!tasks.empty()) co_await drogon::when_all(std::move(tasks));
    }
    co_return;
}

drogon::Task<> Crawler::run() {
    auto db = drogon::app().getDbClient("default");

    {
        auto links = {"https://www.jobberman.com/sitemap-listings-index-en.xml", "https://jobs.micro1.ai/sitemap.xml"};
        std::vector<drogon::Task<>> tasks;
        tasks.reserve(links.size());

        for (auto &&link : links) {
            tasks.push_back(discoverSitemaps(link));
        }

        co_await drogon::when_all(std::move(tasks));
    }

    {
        auto result = co_await db->execSqlCoro(repo::select::sitemaps);

        constexpr std::size_t max_concurrent_tasks = 5;
        std::vector<drogon::Task<>> tasks;
        tasks.reserve(max_concurrent_tasks);

        for (auto &&row : result) {
            auto url = row[0].as<std::string>();
            tasks.push_back(processSitemap(url));

            if (tasks.size() == max_concurrent_tasks) {
                co_await drogon::when_all(std::move(tasks));
                tasks.clear();
                tasks.reserve(max_concurrent_tasks);
            }
        }

        if (!tasks.empty()) co_await drogon::when_all(std::move(tasks));
    }

    co_return;
}
