FROM node:20-alpine

WORKDIR /app

COPY package.json ./

# Remove any existing lock files and node_modules to avoid version conflicts
RUN rm -rf package-lock.json node_modules

# Clear npm cache to avoid outdated dependencies
RUN npm cache clean --force

RUN npm install

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]
