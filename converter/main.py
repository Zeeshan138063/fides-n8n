import sys

import yaml
from models.workflow import Workflow

data = sys.argv[1]

print(
    yaml.dump(
        Workflow.from_json(data).to_fides_config(),
        default_flow_style=False,
        sort_keys=False,
        indent=2,
    )
)
sys.stdout.flush()
