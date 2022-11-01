import json
from typing import Any, Dict, Iterator, List, Optional

from models.nodes import ClientConfig, ConnectorParams, HttpRequest, Node, NodeType


class Workflow:
    """Model representing an n8n workflow with custom Fides nodes"""

    name: str
    connector_params: Optional[ConnectorParams]
    client_config: ClientConfig
    http_requests: List[HttpRequest]

    def __init__(self, filename: str):
        # load the n8n workflow into a JSON object
        data: Dict[str, Any] = json.load(open(filename))
        nodes = data["nodes"]

        self.name = data["name"]
        self.connector_params = self._get_node_by_type(nodes, NodeType.connector_params)  # type: ignore
        self.client_config = self._get_node_by_type(nodes, NodeType.client_config)  # type: ignore
        self.http_requests = self._get_nodes_by_type(nodes, NodeType.http_request)  # type: ignore

    def _get_node_by_type(
        self, nodes: Dict[str, Any], type: NodeType
    ) -> Optional[Node]:
        """Find a single node by type"""

        return next(self._get_nodes_by_type(nodes, type), None)

    @staticmethod
    def _get_nodes_by_type(nodes: Dict[str, Any], type: NodeType) -> Iterator:
        """Return list of filtered nodes"""

        return (type.model(node) for node in nodes if node["type"] == type.name)  # type: ignore

    def to_fides_config(self) -> Dict[str, Any]:
        """Generates a complete Fides SaaS config from an n8n workflow"""

        return {
            "saas_config": {
                "fides_key": "<instance_fides_key>",
                "name": f"{self.name} SaaS Config",
                "type": self.name.lower(),
                "description": f"A sample schema representing the {self.name} connector for Fidesops",
                "version": "0.1.0",
                "connector_params": self.connector_params.to_fides_config(),
                "client_config": self.client_config.to_fides_config(),
                "endpoints": [
                    http_request.to_fides_config()
                    for http_request in self.http_requests
                ],
            }
        }
