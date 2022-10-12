import json
from typing import Any, Dict, Iterable, List, Optional

from enums import NodeType
from nodes import ClientConfig, ConnectorParams, HttpRequest, Node


class Workflow:
    """Model representing an n8n workflow with custom Fides nodes"""

    name: str
    connector_params: Optional[ConnectorParams]
    client_config: Optional[ClientConfig]
    http_requests: List[HttpRequest]

    def __init__(self, filename: str):
        # load the n8n workflow into a JSON object
        data: Dict[str, Any] = json.load(open(filename))
        nodes = data["nodes"]

        self.name = data["name"]
        self.connector_params = self._get_node_by_type(nodes, NodeType.CONNECTOR_PARAMS)
        self.client_config = self._get_node_by_type(nodes, NodeType.CLIENT_CONFIG)
        self.http_requests = self._get_nodes_by_type(nodes, NodeType.HTTP_REQUEST)

    def _get_node_by_type(
        self, nodes: Dict[str, Any], type: NodeType
    ) -> Optional[Node]:
        """Find a single node by type"""
        return next(self._get_nodes_by_type(nodes, type), None)

    @staticmethod
    def _get_nodes_by_type(nodes: Dict[str, Any], type: NodeType) -> Iterable[Node]:
        """Return list of filtered nodes"""
        return (type.model(node) for node in nodes if node["type"] == type.name)

    def to_fides_config(self) -> Dict[str, Any]:
        return {
            "saas_config": {
                "fides_key": "<instance_fides_key>",
                "name": f"{self.name} SaaS Config",
                "type": self.name.lower(),
                "description": f"A sample schema representing the {self.name} connector for Fidesops",
                "version": "0.1.0",
                "endpoints": [
                    http_request.to_fides_config()
                    for http_request in self.http_requests
                ],
            }
        }
