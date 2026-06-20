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
#include <fmt/ranges.h>
#include <lexbor/core/base.h>
#include <lexbor/core/types.h>
#include <lexbor/css/css.h>
#include <lexbor/css/parser.h>
#include <lexbor/css/selectors/selector.h>
#include <lexbor/css/selectors/selectors.h>
#include <lexbor/dom/collection.h>
#include <lexbor/dom/interface.h>
#include <lexbor/dom/interfaces/character_data.h>
#include <lexbor/dom/interfaces/document.h>
#include <lexbor/dom/interfaces/element.h>
#include <lexbor/dom/interfaces/node.h>
#include <lexbor/html/html.h>
#include <lexbor/html/interfaces/document.h>
#include <lexbor/selectors/selectors.h>
#include <lexbor/tag/const.h>
#include <spdlog/common.h>
#include <spdlog/spdlog.h>
#include <trantor/utils/Utilities.h>

#include <boost/iostreams/copy.hpp>
#include <boost/iostreams/device/array.hpp>
#include <boost/iostreams/filter/gzip.hpp>
#include <boost/iostreams/filtering_stream.hpp>
#include <boost/smart_ptr/shared_ptr.hpp>
#include <chrono>
#include <cstddef>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <memory>
#include <nlohmann/json.hpp>
#include <pugixml.hpp>
#include <sstream>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

#include "global.h"
#include "repository.h"
#include "utils.h"

using json = nlohmann::json;

static std::pair<std::shared_ptr<drogon::HttpClient>, std::shared_ptr<drogon::HttpRequest>> createRequest(const std::string &url) {
    Utils utils;

    auto parsed = utils.parseLink(url);

    auto client = drogon::HttpClient::newHttpClient(parsed.first, nullptr, false, false);
    auto request = drogon::HttpRequest::newHttpRequest();

    auto user_agent = env("USER_AGENT", "OreonisDev/0.1");

    request->setMethod(drogon::HttpMethod::Get);
    request->setPath(parsed.second);
    request->addHeader("User-Agent", user_agent);
    request->addHeader("Accept", "*/*");

    return std::make_pair(client, request);
}

drogon::Task<> Crawler::discover_sitemaps(std::string url, std::string source, std::string lastmod) {
    auto parsed = Utils().parseLink(url);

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
        co_return co_await discover_sitemaps(location, source, lastmod);
    }

    if (status == 200) {
        auto client = drogon::app().getDbClient();

        std::string domain = url;
        Utils().getDomain(domain);

        co_await client->execSqlCoro(repo::insert::sitemap, url, domain, source, lastmod);

        std::string body;

        if (response->getHeader("content-type") != "application/gzip") {
            body = response->body();
        } else {
            namespace bio = boost::iostreams;
            bio::filtering_istream in;

            in.push(bio::gzip_decompressor());
            in.push(bio::array_source(response->body().data(), response->body().size()));

            std::ostringstream decompressed;
            bio::copy(in, decompressed);
            body = decompressed.str();
        }

        pugi::xml_document doc;
        pugi::xml_parse_result result = doc.load_buffer(body.data(), body.size());

        if (!result) {
            co_return spdlog::error("XML parsing error for {}: {}", url, result.description());
        }

        std::vector<drogon::Task<>> tasks;
        auto limit = 2;
        tasks.reserve(limit);

        for (const pugi::xpath_node node : doc.select_nodes("//sitemapindex/sitemap/loc")) {
            std::string loc = node.node().child_value();
            std::string lastmod = node.node().parent().child("lastmod").child_value();
            tasks.push_back(std::move(discover_sitemaps(loc, "script", lastmod)));

            if (tasks.size() >= limit) co_await drogon::when_all(std::move(tasks));
        }

        if (!tasks.empty()) co_await drogon::when_all(std::move(tasks));

        co_return;
    }

    co_return;
}

drogon::Task<> Crawler::process_sitemap(std::string url) {
    try {
        auto parsed = Utils().parseLink(url);
        auto request = createRequest(url);

        auto response = co_await request.first->sendRequestCoro(request.second);
        auto status = static_cast<int>(response->statusCode());

        if (status >= 300 && status < 400) {
            auto location = response->getHeader("Location");
            co_return co_await process_sitemap(location);
        }

        auto db = drogon::app().getDbClient();

        std::string body;

        if (response->getHeader("content-type") != "application/gzip") {
            body = response->body();
        } else {
            namespace bio = boost::iostreams;
            bio::filtering_istream in;

            in.push(bio::gzip_decompressor());
            in.push(bio::array_source(response->body().data(), response->body().size()));

            std::ostringstream decompressed;
            bio::copy(in, decompressed);
            body = decompressed.str();
        }

        if (status == 200) {
            pugi::xml_document doc;
            pugi::xml_parse_result result = doc.load_buffer(body.data(), body.size());

            if (!result) {
                co_return spdlog::error("XML parsing error for {}: {}", url, result.description());
            }

            for (const pugi::xpath_node node : doc.select_nodes("//urlset/url/loc")) {
                std::string loc = node.node().child_value();
                std::string lastmod = node.node().parent().child("lastmod").child_value();

                auto domain = loc;
                Utils().getDomain(domain);

                co_await db->execSqlCoro(repo::insert::url, loc, domain, url, lastmod);
            }
        }
    } catch (std::exception &e) {
        spdlog::error("{}: {}", __PRETTY_FUNCTION__, e.what());
    }

    co_return;
}

drogon::Task<> Crawler::hourly_worker() {
    for (auto next = std::chrono::steady_clock::now(); !shutdown_requested.load(); next += std::chrono::hours(1)) {
        while (std::chrono::steady_clock::now() <= next) co_await drogon::sleepCoro(drogon::app().getLoop(), 1.0);

        auto db = drogon::app().getDbClient();
        {
            std::vector<std::string> sitemaps;
            sitemaps.reserve(5);

            sitemaps.push_back("https://www.jobberman.com/sitemap-listings-index-en.xml");
            sitemaps.push_back("https://jobs.micro1.ai/sitemap.xml");
            sitemaps.push_back("https://www.fuzu.com/nigeria/sitemap-index.xml.gz");
            sitemaps.push_back("https://www.myjobmag.com/sitemap-sub-jobs.xml");
            sitemaps.push_back("https://dailyremote.com/sitemap.xml");

            std::vector<drogon::Task<>> tasks;
            tasks.reserve(sitemaps.size());

            for (auto &&sitemap : sitemaps) {
                tasks.push_back(discover_sitemaps(sitemap));
            }

            co_await drogon::when_all(std::move(tasks));
        }
        {
            auto result = co_await db->execSqlCoro(repo::select::sitemaps);

            constexpr std::size_t max_concurrent_tasks = 2;
            std::vector<drogon::Task<>> tasks;
            tasks.reserve(max_concurrent_tasks);

            for (auto &&row : result) {
                auto sitemap = row[0].as<std::string>();
                tasks.push_back(process_sitemap(sitemap));

                if (tasks.size() == max_concurrent_tasks) {
                    co_await drogon::when_all(std::move(tasks));
                    tasks.clear();
                    tasks.reserve(max_concurrent_tasks);
                }
            }
        }
    }

    co_return;
}

drogon::Task<> Crawler::run() {
    co_await drogon::when_all(hourly_worker());
    co_return;
}
