from typing import Any, Dict


class Node:
    """Base node"""

    name: str

    def __init__(self, node: Dict[str, Any]):
        self.name = node["name"]


class HttpRequest(Node):
    """HTTP request node"""

    method: str

    def __init__(self, node):
        super().__init__(node)
        self.method = node["parameters"].get("method", "GET")

    def to_fides_config(self) -> Dict[str, Any]:
        return {"name": self.name, "method": self.method}


class ConnectorParams(Node):
    """Connector params node"""

    def __init__(self, node):
        super().__init__(node)


class ClientConfig(Node):
    """Client config node"""

    def __init__(self, node):
        super().__init__(node)
