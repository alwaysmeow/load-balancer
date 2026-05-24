from locust import HttpUser, between, task


class BalancedApiUser(HttpUser):
    wait_time = between(0.2, 1.5)

    @task(1)
    def homepage(self):
        self.client.get("/")

    @task(4)
    def catalog(self):
        self.client.get("/products")

    @task(4)
    def orders(self):
        self.client.get("/orders")

    @task(1)
    def health(self):
        self.client.get("/health", name="/health")
