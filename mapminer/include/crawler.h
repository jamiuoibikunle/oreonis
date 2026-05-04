#pragma once

#include <drogon/orm/DbClient.h>
#include <drogon/orm/Result.h>
#include <drogon/utils/coroutine.h>

#include <nlohmann/json.hpp>

using json = nlohmann::json;

class Crawler {
   public:
    Crawler() {}
    ~Crawler() {}

    drogon::Task<> run();
    drogon::Task<> processSitemap(std::string, std::string = "manual", std::string = "");
    drogon::Task<> discoverSitemaps(drogon::orm::Result *, std::string);
    drogon::Task<> discoverSitemaps(drogon::orm::Result *, std::string, std::string);
    drogon::Task<> discoverLinks(std::string);
    drogon::Task<> indexLink(std::string, std::string);
};
