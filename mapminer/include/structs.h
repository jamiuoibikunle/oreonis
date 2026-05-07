#pragma once

#include <string>
#include <vector>

struct JobPosting {
    std::string url;
    std::string title;
    std::string description;

    std::string company;
    std::string city;
    std::string region;
    std::string country;
    std::string jobLocationType;

    std::string skills;
    std::string qualifications;
    std::string responsibilities;

    std::string employmentType;
    std::string datePosted;
    std::string validThrough;

    std::string salaryCurrency = "";
    double salaryMin = 0.f;
    double salaryMax = 0.f;
    std::string salaryPeriod = "";
};

struct PostalAddress {
    std::string streetAddress;
    std::string postalCode;
    std::string addressLocality;
    std::string addressRegion;
    std::string addressCountry;
};

struct SitemapSummary {
    bool robots_found;
    int sitemaps_discovered;
    int urls_discovered;
    int unique_urls_discovered;
};

struct Sitemaps {
    std::string url;
    std::vector<std::string> children;
};

struct Urls {
    int priority;
    std::string loc;
    std::string source;
    std::string lastmod;
};

struct Sitemap {
    std::string domain;
    SitemapSummary summary;
    Sitemaps sitemaps;
    Urls urls;
};

struct SitemapUrl {
    std::string loc;
    std::string lastmod;
    std::string image;
};
