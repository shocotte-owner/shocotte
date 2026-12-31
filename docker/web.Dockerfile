# Shocotte web (Next.js 16, single app: public site + admin)
FROM node:26.15.1-alpine

RUN apk add --no-cache tzdata
ENV TZ=Asia/Tokyo

WORKDIR /app

COPY web/package.json web/package-lock.json* ./
RUN npm install

COPY web/ ./

EXPOSE 3000
CMD ["npm", "run", "dev"]
