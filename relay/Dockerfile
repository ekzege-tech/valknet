# ValkNet relay (Node, no dependencies). Build from the repo root:
#   docker build -t valknet-relay relay/
#   docker run -d -p 8790:8790 -v valknet-relay:/data -e REWARD_ADDRESS=<solana address> -e PUBLIC_URL=https://relay.example.org valknet-relay
FROM node:24-alpine
WORKDIR /app
COPY relay-core.mjs ./relay-core.mjs
COPY node/server.mjs ./node/server.mjs
ENV PORT=8790 HOST=0.0.0.0 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 8790
USER node
CMD ["node", "node/server.mjs"]
