import json
from typing import Any, Dict, Iterator, List, Optional

from models.nodes import ClientConfig, ConnectorParams, HttpRequest, Node, NodeType


class Workflow:
    """Model representing an n8n workflow with custom Fides nodes"""

    name: str
    connector_params: Optional[ConnectorParams]
    client_config: ClientConfig
    http_requests: List[HttpRequest]

    def __init__(self, data: Dict[str, Any]):
        # load the n8n workflow into a JSON object
        nodes = data["nodes"]

        self.name = data["name"]
        self.connector_params = self._get_node_by_type(nodes, NodeType.connector_params)
        self.client_config = self._get_node_by_type(nodes, NodeType.client_config)
        self.http_requests = self._get_nodes_by_type(nodes, NodeType.http_request)

    @classmethod
    def from_file(cls, filename: str):
        data: Dict[str, Any] = json.load(open(filename))
        return cls(data)

    @classmethod
    def from_json(cls, input: str):
        data: Dict[str, Any] = json.loads(input)
        return cls(data)

    def _get_node_by_type(
        self, nodes: Dict[str, Any], type: NodeType
    ) -> Optional[Node]:
        """Find a single node by type"""

        found: List[Node] = self._get_nodes_by_type(nodes, type)
        return found[0] if len(found) else None

    @staticmethod
    def _get_nodes_by_type(nodes: Dict[str, Any], type: NodeType) -> List[Node]:
        """Return list of filtered nodes"""

        return [type.model(node) for node in nodes if node["type"] == type.name]

    def to_fides_config(self) -> Dict[str, Any]:
        """Generates a complete Fides SaaS config from an n8n workflow"""

        test_request: Optional[HttpRequest] = next(
            (
                http_request
                for http_request in self.http_requests
                if http_request.test_request
            ),
            None,
        )

        if not test_request:
            raise Exception("Workflow did not specify a test request")

        return {
            "saas_config": {
                "fides_key": "<instance_fides_key>",
                "name": f"{self.name} SaaS Config",
                "type": self.name.lower(),
                "description": f"A sample schema representing the {self.name} connector for Fidesops",
                "version": "0.1.0",
                "connector_params": self.connector_params.to_fides_config(),
                "client_config": self.client_config.to_fides_config(),
                "test_request": test_request.to_fides_config()["requests"]["read"],
                "endpoints": [
                    http_request.to_fides_config()
                    for http_request in self.http_requests
                    if not http_request.test_request
                ],
            }
        }
