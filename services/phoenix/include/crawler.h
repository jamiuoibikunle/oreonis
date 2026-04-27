#pragma once

#include <drogon/utils/coroutine.h>
class Crawler {
   public:
    Crawler() {}
    ~Crawler() {}

    drogon::Task<> run();
};
