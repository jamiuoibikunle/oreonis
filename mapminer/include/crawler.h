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
    drogon::Task<> hourly_worker();
    drogon::Task<> minute_worker();
    drogon::Task<> discover_sitemaps(std::string, std::string = "manual", std::string = "");
    drogon::Task<> process_sitemap(std::string);
    drogon::Task<> process_link(std::string);
};
