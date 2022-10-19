from collections import namedtuple
from enum import Enum
from typing import Any, Dict, Optional

from models.authentication import Authentication, AuthenticationType
from models.fides_config_element import FidesConfigElement


class Node(FidesConfigElement):
    """Base node"""

    name: str

    def __init__(self, node: Dict[str, Any]):
        self.name = node["name"]


class HttpRequest(Node):
    """HTTP request node"""

    method: str
    path: str
    query_params: Optional[Dict[str, Any]]

    def __init__(self, node):
        super().__init__(node)
        self.method = node["parameters"].get("method", "GET")
        self.path = node["parameters"]["path"]
        self.query_params = [
            {"name": parameter["name"], "value": parameter["value"]}
            for parameter in node["parameters"]["queryParametersUi"]["parameter"]
        ]

    def to_fides_config(self) -> Dict[str, Any]:
        """Converts an HTTP request node to the Fides representation"""

        request = {"name": self.name, "method": self.method, "path": self.path}
        if self.query_params:
            request["query_params"] = self.query_params  # type: ignore
        return request


class ConnectorParams(Node):
    """Connector params node"""

    def __init__(self, node):
        super().__init__(node)


class ClientConfig(Node):
    """Client config node"""

    protocol: str
    host: str
    authentication: Authentication

    def __init__(self, node):
        super().__init__(node)
        self.protocol = node["parameters"]["protocol"]
        self.host = node["parameters"]["host"]
        self.authentication = AuthenticationType[
            node["parameters"]["authentication"]
        ].value(node["parameters"])

    def to_fides_config(self) -> Dict[str, Any]:
        """Converts a client config node to the Fides representation"""

        return {
            "protocol": self.protocol,
            "host": self.host,
            "authentication": self.authentication.to_fides_config(),
        }


class NodeType(namedtuple("NodeType", "name model"), Enum):
    """Enum mapping the raw n8n node names to the appropriate models"""

    connector_params = "n8n-nodes-base.connectorParams", ConnectorParams
    client_config = "n8n-nodes-base.clientConfig", ClientConfig
    http_request = "n8n-nodes-base.httpRequest", HttpRequest

    def __str__(self) -> str:
        return self.name
