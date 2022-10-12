from collections import namedtuple
from enum import Enum

from nodes import ClientConfig, ConnectorParams, HttpRequest


class NodeType(namedtuple("NodeType", "name model"), Enum):
    """Enum mapping the raw n8n node names to the appropriate models"""

    CONNECTOR_PARAMS = "n8n-nodes-base.connectorParams", ConnectorParams
    CLIENT_CONFIG = "n8n-nodes-base.clientConfig", ClientConfig
    HTTP_REQUEST = "n8n-nodes-base.httpRequest", HttpRequest

    def __str__(self) -> str:
        return self.name
