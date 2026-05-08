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
#include <lexbor/dom/interface.h>
#include <lexbor/dom/interfaces/node.h>
#include <lexbor/html/html.h>
#include <lexbor/html/interfaces/document.h>
#include <lexbor/selectors/selectors.h>
#include <lexbor/tag/const.h>
#include <spdlog/common.h>
#include <spdlog/spdlog.h>
#include <trantor/utils/Utilities.h>

#include <algorithm>
#include <chrono>
#include <cstddef>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <nlohmann/json.hpp>
#include <pugixml.hpp>
#include <regex>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <vector>

#include "global.h"
#include "repository.h"
#include "structs.h"
#include "utils.h"

using json = nlohmann::json;

std::string findHiringOrganization(const json &reference, std::string &id) {
    auto organization = std::find_if(reference.begin(), reference.end(),
                                     [&id](const json &item) { return item.at("@type") == "Organization" && item.at("@id") == id; });

    auto name = organization->value("name", "");

    return name;
}
PostalAddress findJobLocation(const json &reference, std::string &id) {
    auto place = std::find_if(reference.begin(), reference.end(),
                              [&id](const json &item) { return item.at("@type") == "Place" && item.at("@id") == id; });

    auto postal = std::find_if(reference.begin(), reference.end(), [&](const json &item) {
        return place->value("address", json()).contains("@id") && item.at("@type") == "PostalAddress" &&
               item.at("@id") == place->value("address", json()).at("@id");
    });

    PostalAddress address = {};
    if (postal != reference.end()) {
        address.streetAddress = postal->value("streetAddress", "");
        address.postalCode = postal->value("postalCode", "");
        address.addressLocality = postal->value("addressLocality", "");
        address.addressRegion = postal->value("addressRegion", "");
        address.addressCountry = postal->value("addressCountry", "");
    }

    return address;
}

JobPosting parseJobPosting(const json &accumulator, const json &reference) {
    JobPosting posting;

    if (accumulator.value("@type", "") == "JobPosting") {
        if (accumulator.contains("title") && accumulator.at("title").is_string()) {
            posting.title = accumulator.at("title");
        }
        if (accumulator.contains("description") && accumulator.at("description").is_string()) {
            posting.description = accumulator.at("description");
        }

        if (accumulator.contains("hiringOrganization") && accumulator.at("hiringOrganization").is_object()) {
            auto company = accumulator.at("hiringOrganization").value("name", "");
            auto id = accumulator.at("hiringOrganization").value("@id", "");

            if (company.empty() && !id.empty()) {
                company = findHiringOrganization(reference, id);
            }
            posting.company = company;
        }

        if (accumulator.contains("jobLocation") && accumulator.at("jobLocation").is_object()) {
            auto id = accumulator.at("jobLocation").value("@id", "");
            if (!id.empty()) {
                auto address = findJobLocation(reference, id);

                posting.city = address.streetAddress;
                posting.region = address.addressRegion;
                posting.country = address.addressCountry;
            }
        }

        if (accumulator.contains("baseSalary") && accumulator.at("baseSalary").is_object()) {
            auto currency = accumulator.at("baseSalary").value("currency", "");
            if (!currency.empty()) {
                posting.salaryCurrency = currency;
            }

            auto value = accumulator.at("baseSalary").value("value", json());
            if (value.is_object()) {
                if (value.contains("minValue") && value.at("minValue").is_number()) {
                    posting.salaryMin = value.at("minValue").get<float>();
                }

                if (value.contains("maxValue") && value.at("maxValue").is_number()) {
                    posting.salaryMax = value.at("maxValue").get<float>();
                }

                if (value.contains("unitText") && value.at("unitText").is_string()) {
                    posting.salaryPeriod = value.at("unitText").get<std::string>();
                }
            }
        }

        if (accumulator.contains("jobLocationType") && accumulator.at("jobLocationType").is_string()) {
            posting.jobLocationType = accumulator.at("jobLocationType");
        }

        if (accumulator.contains("skills") && accumulator.at("skills").is_array()) {
            std::string skills = fmt::format("{}", fmt::join(accumulator.at("skills").get<std::vector<std::string>>(), ","));
            posting.skills = skills;
        }

        if (accumulator.contains("qualifications") && accumulator.at("qualifications").is_string()) {
            posting.qualifications = accumulator.at("qualifications");
        }

        if (accumulator.contains("employmentType") && accumulator.at("employmentType").is_string()) {
            posting.employmentType = accumulator.at("employmentType");
        }

        if (accumulator.contains("datePosted") && accumulator.at("datePosted").is_string()) {
            posting.datePosted = accumulator.at("datePosted");
        }

        if (accumulator.contains("validThrough") && accumulator.at("validThrough").is_string()) {
            posting.validThrough = accumulator.at("validThrough");
        }
    }

    return posting;
}

JobPosting parseJobPosting(const json &accumulator) {
    JobPosting posting;

    if (accumulator.is_object() && accumulator.value("@type", "") == "JobPosting") return parseJobPosting(accumulator, accumulator);

    if (accumulator.is_array()) {
        for (const auto &item : accumulator) {
            if (item.contains("@graph") && item.at("@graph").is_array()) {
                for (const auto &subitem : item.at("@graph")) {
                    if (subitem.value("@type", "") == "JobPosting") return parseJobPosting(subitem, item.at("@graph"));
                }
            }

            if (item.value("@type", "") == "JobPosting") return parseJobPosting(item, item);
        }
    }

    return posting;
}

json extractLDJson(std::string_view body) {
    constexpr auto sel_str = "script";

    auto *doc = lxb_html_document_create();
    auto *css = lxb_css_parser_create();
    auto *sel = lxb_selectors_create();

    lxb_css_parser_init(css, nullptr);
    lxb_selectors_init(sel);
    lxb_html_document_parse(doc, (const lxb_char_t *)body.data(), body.size());

    auto *list = lxb_css_selectors_parse(css, (const lxb_char_t *)sel_str, std::strlen(sel_str));

    json out;

    auto status = lxb_selectors_find(
        sel, lxb_dom_interface_node(doc), list,
        [](lxb_dom_node_t *node, unsigned int, void *user) -> lxb_status_t {
            size_t len = 0;
            auto *txt = lxb_dom_node_text_content(node, &len);

            if (txt == nullptr || len == 0) return LXB_STATUS_OK;

            auto content = std::string(reinterpret_cast<const char *>(txt), len);

            if (content.find("JobPosting") == std::string::npos) return LXB_STATUS_OK;

            auto parsed = json::parse(content, nullptr, false);

            if (parsed.is_discarded()) {
                std::regex regex(R"(\{\\?\"@context.*?(?=\"\]\))(?![,]))");
                std::smatch match;

                if (std::regex_search(content, match, regex)) {
                    std::string unescaped = json::parse("\"" + match[0].str() + "\"");
                    parsed = json::parse(unescaped);
                };
            }

            auto *out = static_cast<json *>(user);
            out->push_back(parsed);

            return LXB_STATUS_OK;
        },
        &out);

    lxb_css_selector_list_destroy_memory(list);
    lxb_selectors_destroy(sel, true);
    lxb_css_parser_destroy(css, true);
    lxb_html_document_destroy(doc);

    return out;
}

drogon::Task<> Crawler::discoverSitemaps(std::string url, std::string source, std::string lastmod) {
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
        co_return co_await discoverSitemaps(location, source, lastmod);
    }

    if (status == 200) {
        auto client = drogon::app().getDbClient();

        std::string domain = url;
        Utils().getDomain(domain);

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
    try {
        auto db = drogon::app().getDbClient();

        auto links = Utils().parseLink(url);

        auto client = drogon::HttpClient::newHttpClient(links.first, nullptr, false, false);
        auto request = drogon::HttpRequest::newHttpRequest();

        request->setMethod(drogon::HttpMethod::Get);
        request->setPath(links.second);
        request->addHeader("User-Agent", "Phoenix/0.1");
        request->addHeader("Accept", "*/*");

        auto response = co_await client->sendRequestCoro(request);
        auto status = static_cast<int>(response->statusCode());

        if (status >= 300 && status < 400) {
            auto location = response->getHeader("Location");
            co_return co_await processLink(location);
        }

        if (status != 200) {
            throw std::runtime_error("Unexpected status code: " + std::to_string(status));
        }

        auto body = response->getBody();
        auto result = extractLDJson(body);

        auto posting = parseJobPosting(result);

        if (posting.title.empty()) throw std::runtime_error("Empty title for " + url);

        co_await db->execSqlCoro(repo::insert::job_posting, url, posting.title, posting.description, posting.company, posting.city,
                                 posting.region, posting.country, posting.jobLocationType, posting.skills, posting.qualifications,
                                 posting.responsibilities, posting.employmentType, posting.datePosted, posting.validThrough,
                                 posting.salaryCurrency, posting.salaryMin, posting.salaryMax, posting.salaryPeriod);

        co_await db->execSqlCoro(repo::update::url, "processed", url);
    } catch (std::exception &e) {
        spdlog::error("{}: {}", __PRETTY_FUNCTION__, e.what());
    }

    co_return;
}

drogon::Task<> Crawler::processSitemap(std::string url) {
    try {
        auto parsed = Utils().parseLink(url);

        auto domain = url;
        Utils().getDomain(domain);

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

        auto db = drogon::app().getDbClient();

        if (status == 200) {
            pugi::xml_document doc;
            pugi::xml_parse_result result = doc.load_buffer(response->body().data(), response->body().size());

            if (!result) {
                co_return spdlog::error("XML parsing error for {}: {}", url, result.description());
            }

            for (const pugi::xpath_node node : doc.select_nodes("//urlset/url/loc")) {
                std::string loc = node.node().child_value();
                std::string lastmod = node.node().parent().child("lastmod").child_value();

                auto id = drogon::utils::getMd5(loc);

                auto domain = loc;
                Utils().getDomain(domain);

                co_await db->execSqlCoro(repo::insert::url, id, loc, "discovered", domain, url, lastmod);
            }
        }

        auto limit = 10;
        auto result = co_await db->execSqlCoro(repo::select::urls, domain, limit);

        auto tasks = std::vector<drogon::Task<>>();
        tasks.reserve(limit);

        for (const auto &row : result) {
            auto id = row[0].as<std::string>();
            auto url = row[1].as<std::string>();

            tasks.push_back(processLink(url));

            if (tasks.size() >= limit) {
                co_await drogon::when_all(std::move(tasks));
                tasks.clear();
            };
        }

        if (!tasks.empty()) {
            co_await drogon::when_all(std::move(tasks));
            tasks.clear();
        }
    } catch (std::exception &e) {
        spdlog::error("{}: {}", __PRETTY_FUNCTION__, e.what());
    }

    co_return;
}

drogon::Task<> Crawler::run() {
    auto next = std::chrono::steady_clock::now();

    while (!shutdown_requested.load()) {
        auto now = std::chrono::steady_clock::now();

        if (now >= next) {
            next += std::chrono::minutes(15);
            auto db = drogon::app().getDbClient("default");

            {
                auto links = {"https://www.jobberman.com/sitemap-listings-index-en.xml"};
                std::vector<drogon::Task<>> tasks;
                tasks.reserve(links.size());

                for (auto &&link : links) {
                    tasks.push_back(discoverSitemaps(link));
                }

                co_await drogon::when_all(std::move(tasks));
            }

            {
                auto result = co_await db->execSqlCoro(repo::select::sitemaps);

                constexpr std::size_t max_concurrent_tasks = 2;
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
        }

        co_await drogon::sleepCoro(drogon::app().getLoop(), 1.0);
    }

    spdlog::info("Returning from Crawler::run. Shutdown signal acquired.");
    co_return;
}
