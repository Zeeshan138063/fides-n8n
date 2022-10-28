import yaml
from models.workflow import Workflow

print(
    yaml.dump(
        Workflow("./converter/workflows/square.json").to_fides_config(),
        default_flow_style=False,
        sort_keys=False,
        indent=2,
    )
)
