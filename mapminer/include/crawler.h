#pragma once

#include <drogon/orm/DbClient.h>
#include <drogon/orm/Result.h>
#include <drogon/utils/coroutine.h>

#include <memory>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

class Crawler {
   public:
    Crawler() {}
    ~Crawler() {}

    drogon::Task<> run();
    drogon::Task<> processURL(std::string);
    drogon::Task<> discoverSitemaps(drogon::orm::Result *, std::string);
    drogon::Task<> discoverSitemaps(drogon::orm::Result *, std::string, std::string);
    drogon::Task<> discoverLinks(std::string);
    drogon::Task<bool> shouldIndexLink(std::string);
    drogon::Task<> indexLink(std::string, std::string);
    drogon::Task<> batchInsertURLS(json links, std::shared_ptr<drogon::orm::DbClient> &conn);
    drogon::Task<json> getSiteLinks(std::string url);
    drogon::Task<json> getSiteLinks(std::string url, std::string path, json &links);
};
