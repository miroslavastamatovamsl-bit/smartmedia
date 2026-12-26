# Етап 1: компилиране. Файловете са еднакви за всяка архитектура, затова винаги на машината на runner-а.  
FROM --platform=$BUILDPLATFORM node:22-alpine AS builder  
WORKDIR /app  
RUN npm install -g pnpm@10  
COPY package.json pnpm-lock.yaml ./  
RUN pnpm install --frozen-lockfile  
COPY . .  
# Приложението се обслужва от корена на домейна  
ENV VITE_BASE=/  
RUN pnpm build  

# Етап 2: nginx със статичните файлове  
FROM nginx:alpine  
COPY nginx.conf /etc/nginx/conf.d/default.conf  
COPY --from=builder /app/dist /usr/share/nginx/html  
EXPOSE 80  