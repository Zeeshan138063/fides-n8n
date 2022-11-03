import { IExecuteFunctions } from 'n8n-core';
import { INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';

export class IdentityParams implements INodeType {
	description: INodeTypeDescription = {
		documentationUrl: 'https://ethyca.github.io/fides/2.0.0/guides/query_execution/',
		displayName: 'Identity Params',
		name: 'identityParams',
		icon: 'fa:user',
		group: ['input'],
		version: [1, 2],
		subtitle: '',
		description: 'Identity Params',
		defaults: {
			name: 'Identity Params',
			color: '#FF6D5A',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [],
		maxNodes: 1,
		properties: [
			// ----------------------------------
			//           v2 params
			// ----------------------------------
			{
				displayName: 'Email',
				name: 'email',
				placeholder: 'test@example.com',
				noDataExpression: true,
				default: '',
				type: 'string',
				description: 'An email identity value to use for execution testing',
			},
			{
				displayName: 'Phone Number',
				name: 'phoneNumber',
				placeholder: '999-999-9999',
				noDataExpression: true,
				default: '',
				type: 'string',
				description: 'A phone number identity value to use for execution testing',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		// identity node is just a pass through - it doesn't add or transform any data
		// instead, it defines parameters in the workflow scope, so that they can
		// then be referenced in the variable selectors of downstream nodes

		const items = this.getInputData();
		return this.prepareOutputData(items);
	}
}
