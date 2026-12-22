FROM node:20

# تثبيت Lua 5.4 و Python 3 نظامياً
RUN apt-get update && apt-get install -y \
    lua5.4 \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install

# نسخ مجلد goofyscator وملف server.js
COPY . .

ENV LUA=/usr/bin/lua5.4
ENV PORT=3000

EXPOSE 3000
CMD ["node", "server.js"]