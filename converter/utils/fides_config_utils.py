from re import Match, findall, sub
from typing import Any, Dict, List

IDENTITY_REGEX: str = '(=?\{\{\$identity\["(.+?)"\]\}\})'
DATASET_REFERENCE_REGEX: str = '(=?\{\{\$node\["(.+?)"\].json(\[".+?"\])\}\})'
PATH_ELEMENT_REGEX: str = '\["(.+?)"\]'
LEADING_EQUALS_REGEX: str = "(=?)(.+)"


def _param_token(param_name):
    return f"<{param_name}>"


def _identity_param_object(identity_key: str):
    return {
        "name": identity_key,
        "identity": identity_key,
    }


def _dataset_reference_object(reference_name: str, collection: str, field: str):
    return {
        "name": reference_name,
        "references": [
            {
                "dataset": "<instance_fides_key>",
                "field": f"{collection}.{field}",
                "direction": "from",
            }
        ],
    }


def process_field_params(
    raw_field_value: str, param_values: List[Dict[str, Any]]
) -> str:
    """
    Processes any parameters in the provided raw field value string,
    replacing the parameters with parameter tokens, and returns the
    transformed string. The function also adds to the provided
    `param_values` list the param_value objects that correspond
    to the parameter tokens replaced in the processed field string
    """

    def identity_repl(m: Match):
        # 2nd capture group is the identity key
        identity_key = m.group(2)
        param_values.append(_identity_param_object(identity_key))
        return _param_token(identity_key)

    def dataset_reference_repl(m: Match):
        # 2nd capture group is the collection (node) name
        collection = m.group(2)

        # 3rd capture group is the field, enclosed in brackets: `["field"]`
        # but it could be a nested path (with index, i.e. bracket) syntax
        # so we translate to dot-separated path, for fides saas config
        field_path = ".".join(findall(PATH_ELEMENT_REGEX, m.group(3)))

        reference_name = f"{collection}:{field_path}".replace(" ", "_")
        param_values.append(
            _dataset_reference_object(reference_name, collection, field_path)
        )
        return _param_token(reference_name)

    processed_field_value = sub(IDENTITY_REGEX, identity_repl, raw_field_value)
    processed_field_value = sub(
        DATASET_REFERENCE_REGEX, dataset_reference_repl, processed_field_value
    )
    # some fields from n8n come with a leading `=` - strip this if so
    processed_field_value = sub(LEADING_EQUALS_REGEX, r"\2", processed_field_value)
    return processed_field_value
