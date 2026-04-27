#include "crawler.h"

#include <drogon/HttpClient.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpTypes.h>
#include <drogon/drogon.h>
#include <drogon/utils/Utilities.h>
#include <drogon/utils/coroutine.h>
#include <spdlog/common.h>
#include <spdlog/spdlog.h>

#include <cstdlib>
#include <fstream>
#include <functional>
#include <nlohmann/json.hpp>
#include <pugixml.hpp>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>

#include "global.h"
#include "utils.h"

using json = nlohmann::json;

using ToolFn = std::function<json(const json &args)>;

struct Tool {
    std::string name;
    std::string description;
    std::function<std::string(std::string)> execute;
};

class Agent {
   public:
    Agent(std::string &url, std::string &model) : url(url), model(model) {}
    ~Agent() {}

    std::string loadPrompts(std::string path) {
        std::ifstream file(path);
        std::ostringstream result;

        if (!file.is_open()) {
            spdlog::error("Failed to open file: {}", path);
            return "";
        }

        result << file.rdbuf();

        return result.str();
    };

    drogon::Task<json> getSiteLinks(std::string url, std::string path, json &links) {
        spdlog::info("Getting site links for {}{}", url, path);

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

                links.push_back(loc);
            }
        }

        co_return links;
    }

    drogon::Task<json> getSiteLinks(std::string url) {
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

    drogon::Task<std::string> invoke(json &messages) {
        auto token = env("X_API_KEY");
        auto client = drogon::HttpClient::newHttpClient(url, nullptr, false, false);
        auto request = drogon::HttpRequest::newHttpRequest();

        request->setMethod(drogon::HttpMethod::Post);
        request->setPath("/gemma/v1/chat/completions");
        request->addHeader("Content-Type", "application/json");
        request->addHeader("X-API-Key", token);

        json prompt = {{"model", model}, {"messages", messages}, {"tools", getTools()}};

        request->setBody(prompt.dump());

        auto response = co_await client->sendRequestCoro(request);

        if (response->statusCode() != 200) {
            spdlog::error("API returned non-200 status={} body={}",
                          static_cast<int>(response->statusCode()), response->body());
            co_return "";
        };

        co_return std::string(response->body());
    }

    drogon::Task<std::string> refine(std::string history) {
        json prompts = loadPrompts("prompts/refine.md");

        json messages = {{{"role", "system"}, {"content", prompts}},
                         {{"role", "user"}, {"content", history}}};

        auto result = co_await invoke(messages);

        co_return result;
    }

    drogon::Task<json> process(std::string query) {
        auto uuid = drogon::utils::getUuid();

        spdlog::info("event={} id={} url={} model={} query={}", "process", uuid, url, model, query);

        auto system_prompt = loadPrompts("prompts/system.md");

        json messages = {{{"role", "system"}, {"content", system_prompt}},
                         {{"role", "user"}, {"content", query}}};

        std::string response;
        int max_iterations = 5;

        for (auto i = 0; i < max_iterations; i++) {
            if (!response.empty()) break;

            auto result = co_await invoke(messages);
            if (result.empty()) {
                spdlog::error("Empty response from API, aborting");
                break;
            }

            auto parsed = json::parse(result);
            auto message = parsed["choices"][0]["message"];

            if (!message.contains("tool_calls")) {
                response = message["content"].get<std::string>();
                continue;
            }

            messages.push_back(message);

            for (const auto &tc : message["tool_calls"]) {
                std::string name = tc["function"]["name"].get<std::string>();
                std::string arguments = tc["function"]["arguments"].get<std::string>();
                std::string tc_id = tc["id"].get<std::string>();

                spdlog::info("Function call: name={}, arguments={}", name, arguments);

                std::string result;
                if (registry.find(name) != registry.end()) {
                    std::string input = json::parse(arguments).at("input").get<std::string>();
                    result = registry.at(name).execute(input);
                } else {
                    result = "Error: unknown function " + name;
                }

                messages.push_back(
                    {{"role", "tool"}, {"tool_call_id", tc_id}, {"content", result}});
            }
        }

        co_return {{"message", response}, {"context", messages}};
    }

    drogon::Task<> respond(std::string query) {
        auto result = co_await process(query);

        auto message = co_await refine(result.dump());
        auto parsed = json::parse(message);
        spdlog::info("Refined response - {}", parsed["choices"][0]["message"].dump());
        spdlog::info(parsed["choices"][0]["message"]["reasoning_content"]);

        co_return;
    }

    void registerTools() {
        registry["get_weather"] = Tool{
            .name = "get_weather",
            .description = "Search for weather information for country or city",
            .execute = [](std::string q) { return "Weather in " + q + " is 22 degrees Celsius"; }};
    };

    json getTools() const {
        json tools = json::array();

        for (const auto &[name, tool] : registry) {
            json payload;

            json params = {
                {"type", "object"},
                {"properties",
                 {{"input", {{"type", "string"}, {"description", "Input for the tool"}}}}},
                {"required", {"input"}}};

            tools.push_back({{"type", "function"},
                             {"function",
                              {{"name", tool.name},
                               {"description", tool.description},
                               {"parameters", params}}}});
        }

        return tools;
    }

    std::unordered_map<std::string, Tool> registry;

   private:
    std::string url;
    std::string model;
};

drogon::Task<> Crawler::run() {
    std::string api_url = "https://inference.eagleairesearch.com";
    std::string model = "Meta-Llama-3.1-8B-Instruct-Q4_K_M";

    Agent agent(api_url, model);
    agent.registerTools();

    // co_await agent.respond("What is the weather in Ekiti Nigeria?");
    auto links = co_await agent.getSiteLinks("https://jobberman.com");
    spdlog::info("Links for Jobberman: {}", links.size());

    auto _links = co_await agent.getSiteLinks("http://afterschoolafrica.com");
    spdlog::info("Links for ASA: {}", _links.size());

    co_return;
}
