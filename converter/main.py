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
print("\n\n********************\n\n")
print(
    yaml.dump(
        Workflow("./converter/workflows/zendesk_adam_testing.json").to_fides_config(),
        default_flow_style=False,
        sort_keys=False,
        indent=2,
    )
)
