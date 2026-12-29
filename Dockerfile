FROM node:20-bookworm

# تثبيت Lua + Python + أدوات البناء
RUN apt-get update && apt-get install -y \
    lua5.4 \
    python3 \
    python3-pip \
    curl \
    unzip \
    git \
    cmake \
    build-essential \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# تثبيت .NET SDK 8
RUN curl -sSL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh && \
    chmod +x /tmp/dotnet-install.sh && \
    /tmp/dotnet-install.sh --channel 8.0 --install-dir /usr/share/dotnet && \
    ln -s /usr/share/dotnet/dotnet /usr/bin/dotnet

ENV PATH="$PATH:/usr/share/dotnet"
ENV DOTNET_CLI_TELEMETRY_OPTOUT=1
ENV DOTNET_NOLOGO=1

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# بناء MoonSec
RUN cd /app/MoonsecDeobfuscator-master && \
    dotnet build -c Release -o /app/moonsec_build

ENV LUA=/usr/bin/lua5.4
ENV PYTHON_BIN=python3
ENV MOONSEC_DLL=/app/moonsec_build/MoonsecDeobfuscator.dll
ENV PORT=3000

EXPOSE 3000
CMD ["node", "server.js"]