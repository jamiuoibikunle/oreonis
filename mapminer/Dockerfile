FROM ubuntu:24.04 AS build

RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    build-essential \
    g++ \
    libsqlite3-dev \
    && rm -rf /var/lib/apt/lists/*


RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

RUN pip3 install --no-cache-dir cmake==3.25.0 conan

WORKDIR /usr/src/app
COPY . .

RUN conan profile detect --force && \
    conan install . --output-folder=. --build=missing --settings=build_type=Release


RUN . build/Release/generators/conanbuild.sh && \
    cmake --preset conan-release && \
    cmake --build --preset conan-release

FROM ubuntu:24.04 AS runtime

RUN apt-get update && apt-get install -y \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

COPY --from=build /usr/src/app/build/Release/mapminer /usr/src/app/
COPY --from=build /usr/src/app/config/ /usr/src/app/config/
COPY --from=build /usr/src/app/migrations/ /usr/src/app/migrations/

VOLUME ["/usr/src/app/database"]

CMD ["./mapminer", "./config/database.json"]
