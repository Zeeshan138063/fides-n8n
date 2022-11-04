from collections import defaultdict, namedtuple
from enum import Enum
from json import dumps
from typing import Any, Dict, List

import yaml
from models.authentication import Authentication, AuthenticationType
from models.fides_config_element import FidesConfigElement
from utils.fides_config_utils import (
    process_client_config_value,
    process_field_params,
    process_filter_value,
)


class literal_string(str):
    pass


def literal_string_representer(dumper, data):
    return dumper.represent_scalar("tag:yaml.org,2002:str", data, style="|")


yaml.add_representer(literal_string, literal_string_representer)


class Node(FidesConfigElement):
    """Base node"""

    name: str

    def __init__(self, node: Dict[str, Any]):
        self.name = node["name"]


class HttpRequest(Node):
    """HTTP request node"""

    def __init__(self, node):
        super().__init__(node)
        self.param_values = []
        self.method = node["parameters"].get("requestMethod", "GET")
        self.test_request = node["parameters"].get("testRequest", False)
        self.ignore_errors = node["parameters"].get("ignoreErrors", False)
        self.path = process_field_params(node["parameters"]["path"], self.param_values)
        self.data_path = node["parameters"].get("dataPath", "")
        query_params_ui = node["parameters"].get("queryParametersUi", {})
        if query_params_ui:
            self.query_params = [
                {
                    "name": parameter["name"],
                    "value": process_field_params(
                        parameter["value"], self.param_values
                    ),
                }
                for parameter in query_params_ui["parameter"]
            ]

        header_params_ui = node["parameters"].get("headerParametersUi", {})
        if header_params_ui:
            self.headers = [
                {
                    "name": parameter["name"],
                    "value": process_field_params(
                        parameter["value"], self.param_values
                    ),
                }
                for parameter in header_params_ui["parameter"]
            ]

        raw_body_param = node["parameters"].get("bodyParametersRaw", {})
        if raw_body_param:
            self.body = process_field_params(raw_body_param, self.param_values)

        body_params_ui = node["parameters"].get("bodyParametersUi", {})
        if body_params_ui:
            self.body = dumps(
                {
                    parameter["name"]: process_field_params(
                        parameter["value"], self.param_values
                    )
                    for parameter in body_params_ui["parameter"]
                }
            )

        postprocessors = node["parameters"].get("postprocessors", {})
        if postprocessors:
            self.postprocessors = [
                {
                    "strategy": postprocessor["strategy"].lower(),
                    "configuration": {
                        "field": postprocessor["field"],
                        "exact": postprocessor["exact"],
                        "case_sensitive": postprocessor["case_sensitive"],
                        "value": process_filter_value(postprocessor["value"]),
                    },
                }
                for postprocessor in postprocessors["postprocessor"]
            ]

    def to_fides_config(self) -> Dict[str, Any]:
        """Converts an HTTP request node to the Fides representation"""

        # currently we only support read requests - later we'll need to update
        # for update request support
        endpoint = {"name": self.name, "requests": {}}
        read_request = {"method": self.method, "path": self.path}
        if self.data_path:
            read_request["data_path"] = self.data_path
        if self.ignore_errors:
            read_request["ignore_errors"] = True
        if hasattr(self, "query_params"):
            read_request["query_params"] = self.query_params  # type: ignore
        if hasattr(self, "headers"):
            read_request["headers"] = self.headers  # type: ignore
        if hasattr(self, "body"):
            read_request["body"] = literal_string(self.body + "\n")
        if hasattr(self, "postprocessors"):
            read_request["postprocessors"] = self.postprocessors
        if self.param_values:
            read_request["param_values"] = self.param_values
        endpoint["requests"]["read"] = read_request
        return endpoint


class ConnectorParams(Node):
    """Connector params node"""

    param_list: List

    def __init__(self, node):
        super().__init__(node)
        self.param_list = (
            node.get("parameters", []).get("connectorParams", []).get("parameter", [])
        )

    def to_fides_config(self) -> Dict[str, Any]:
        """Converts a client config node to the Fides representation"""

        connector_params = []
        for param in self.param_list:
            connector_param = {"name": param["name"]}

            default_value = param.get("defaultValue", "")
            if default_value:
                connector_param["default_value"] = default_value

            paramOptions = param.get("paramOptions", {}).get("paramOptionsWrapper", [])
            options = [paramOption["option"] for paramOption in paramOptions]

            if options:
                connector_param["options"] = options
                connector_param["multiselect"] = param.get("multiselectEnabled", False)

            connector_params.append(connector_param)

        return connector_params


class ClientConfig(Node):
    """Client config node"""

    protocol: str
    host: str
    authentication: Authentication

    def __init__(self, node):
        super().__init__(node)
        self.protocol = node["parameters"]["protocol"]
        self.host = process_client_config_value(node["parameters"]["host"])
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
