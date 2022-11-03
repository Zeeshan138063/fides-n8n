import { IExecuteFunctions } from 'n8n-core';
import { INodeExecutionData, INodeParameters, INodeType, INodeTypeDescription } from 'n8n-workflow';

export class ConnectorParams implements INodeType {
	description: INodeTypeDescription = {
		documentationUrl:
			'https://ethyca.github.io/fides/2.0.0/saas_connectors/saas_config/#connector-params',
		displayName: 'Connector Params',
		name: 'connectorParams',
		icon: 'file:ConnectorParams.svg',
		group: ['input'],
		version: [1, 2],
		subtitle: '',
		description: 'Connector parameters',
		defaults: {
			name: 'Connector Params',
			color: '#2200DD',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [],
		maxNodes: 1,
		properties: [
			{
				displayName: '',
				name: 'connectorParams',
				placeholder: 'Add Param',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				displayOptions: {},
				description: 'Connector parameters to set',
				default: {},
				options: [
					{
						name: 'parameter',
						displayName: '',
						values: [
							{
								displayName: 'Name',
								name: 'name',
								type: 'string',
								noDataExpression: true,
								default: '',
								description: 'Name of the parameter',
							},
							{
								displayName: 'Default Value',
								name: 'defaultValue',
								type: 'string',
								noDataExpression: true,
								default: '',
								description: 'Default value to set for the parameter',
							},
							{
								displayName: 'Workflow Execution Value',
								name: 'value',
								type: 'string',
								noDataExpression: true,
								default: '',
								description: 'Value to set for n8n execution',
							},
							{
								displayName: 'Options',
								name: 'paramOptions',
								placeholder: 'Add Option',
								type: 'fixedCollection',
								typeOptions: {
									multipleValues: true,
								},
								description: 'Allowed option for parameter value',
								default: {},
								options: [
									{
										name: 'paramOptionsWrapper',
										displayName: '',
										values: [
											{
												displayName: 'Option',
												name: 'option',
												noDataExpression: true,
												type: 'string',
												default: '',
												description: 'Allowed option for parameter value',
											},
										],
									},
								],
							},
							{
								displayName: 'Multiselect',
								name: 'multiselectEnabled',
								description:
									'Whether multiple values from the defined options may be used on any given parameterization',
								type: 'boolean',
								noDataExpression: true,
								default: false,
							},
						],
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		return this.prepareOutputData(items);
	}
}
