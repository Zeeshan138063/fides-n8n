from abc import ABC, abstractmethod
from enum import Enum
from typing import Any, Dict


class Authentication(ABC):
    """Base class for authentication"""

    @abstractmethod
    def to_fides_config(self) -> Dict[str, Any]:
        """Convert to the Fides representation"""


class BasicAuthentication(Authentication):
    """Basic authentication"""

    username: str
    password: str

    def __init__(self, parameters: Dict[str, Any]) -> None:
        self.username = parameters["username"]
        self.password = parameters["password"]

    def to_fides_config(self) -> Dict[str, Any]:
        return {
            "strategy": "basic",
            "configuration": {
                "username": self.username,
                "password": self.password,
            },
        }


class BearerAuthentication(Authentication):
    """Bearer authentication"""

    token: str

    def __init__(self, parameters: Dict[str, Any]) -> None:
        self.token = parameters["token"]

    def to_fides_config(self) -> Dict[str, Any]:
        return {
            "strategy": "bearer",
            "configuration": {"token": self.token},
        }


class AuthenticationType(Enum):
    """Enum mapping the authentication name to the appropriate models"""

    basic = BasicAuthentication
    bearer = BearerAuthentication
