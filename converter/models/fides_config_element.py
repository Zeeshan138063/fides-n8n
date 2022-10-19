from abc import ABC, abstractmethod
from typing import Any, Dict


class FidesConfigElement(ABC):
    """Base class representing a model that can be converted to a Fides SaaS config element"""

    @abstractmethod
    def to_fides_config(self) -> Dict[str, Any]:
        """Convert to Fides SaaS config representation"""
