import express from "express";
import morgan from "morgan";

const app = express();
const port = Number(process.env.PORT || 3000);
const serviceName = process.env.SERVICE_NAME || "orders-service";
const instanceId = process.env.INSTANCE_ID || serviceName;

const orders = [
  { id: "ord-9001", customer: "Ada", total: 188, status: "paid" },
  { id: "ord-9002", customer: "Linus", total: 59, status: "packed" },
  { id: "ord-9003", customer: "Grace", total: 219, status: "shipped" }
];

app.use(
  morgan((tokens, req, res) =>
    JSON.stringify({
      event: "http_request",
      service: serviceName,
      instance: instanceId,
      method: tokens.method(req, res),
      path: tokens.url(req, res),
      status: Number(tokens.status(req, res)),
      response_time_ms: Number(tokens["response-time"](req, res)),
      content_length: Number(tokens.res(req, res, "content-length") || 0)
    })
  )
);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: serviceName, instance: instanceId });
});

app.get("/orders", (_req, res) => {
  res.json({
    service: serviceName,
    instance: instanceId,
    count: orders.length,
    orders
  });
});

app.get("/", (_req, res) => {
  const recent = orders[Math.floor(Math.random() * orders.length)];
  res.json({
    service: serviceName,
    instance: instanceId,
    message: "Order summary is ready",
    recent
  });
});

app.listen(port, () => {
  console.log(JSON.stringify({ event: "service_started", service: serviceName, instance: instanceId, port }));
});
