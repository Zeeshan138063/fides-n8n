import yaml
from workflow import Workflow

print(
    yaml.dump(
        Workflow("./converter/workflows/Zendesk.json").to_fides_config(),
        default_flow_style=False,
        sort_keys=False,
        indent=2,
    )
)
