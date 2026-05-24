import express from "express";
import morgan from "morgan";

const app = express();
const port = Number(process.env.PORT || 3000);
const serviceName = process.env.SERVICE_NAME || "catalog-service";
const instanceId = process.env.INSTANCE_ID || serviceName;

const products = [
  { id: "sku-101", name: "Mechanical keyboard", stock: 12, price: 129 },
  { id: "sku-205", name: "Noise cancelling headphones", stock: 7, price: 219 },
  { id: "sku-330", name: "USB-C hub", stock: 23, price: 59 }
];

morgan.token("body", (_req, res) => res.locals.responseBody || "");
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

app.get("/products", (_req, res) => {
  res.json({
    service: serviceName,
    instance: instanceId,
    count: products.length,
    products
  });
});

app.get("/", (_req, res) => {
  const featured = products[Math.floor(Math.random() * products.length)];
  res.json({
    service: serviceName,
    instance: instanceId,
    message: "Catalog data is ready",
    featured
  });
});

app.listen(port, () => {
  console.log(JSON.stringify({ event: "service_started", service: serviceName, instance: instanceId, port }));
});
