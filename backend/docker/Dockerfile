# CodeVision AI — Sandbox Docker Image
# Supports: Python, Node.js, TypeScript, Java, C/C++, Go, Rust, PHP, C#, Kotlin, Swift

FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Core tools
RUN apt-get update && apt-get install -y \
    python3 python3-pip \
    nodejs npm \
    default-jdk \
    gcc g++ \
    golang \
    rustc cargo \
    php \
    mono-complete \
    curl wget git \
    && rm -rf /var/lib/apt/lists/*

# TypeScript
RUN npm install -g typescript ts-node

# Kotlin
RUN curl -L https://github.com/JetBrains/kotlin/releases/download/v1.9.21/kotlin-compiler-1.9.21.zip -o /tmp/kotlin.zip \
    && apt-get install -y unzip \
    && unzip /tmp/kotlin.zip -d /usr/local \
    && ln -s /usr/local/kotlinc/bin/kotlinc /usr/bin/kotlinc \
    && ln -s /usr/local/kotlinc/bin/kotlin /usr/bin/kotlin \
    && rm /tmp/kotlin.zip

# Python packages
RUN pip3 install numpy pandas requests

# Create sandbox user (no root)
RUN useradd -m -s /bin/bash sandbox
USER sandbox
WORKDIR /code

# No networking, no writes outside /code
