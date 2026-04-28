#pragma once

#include <string>
#include <utility>

class Utils {
   public:
    Utils() {};
    ~Utils() {};

    std::pair<std::string, std::string> parseLink(std::string);
    void getDomain(std::string&);
};
