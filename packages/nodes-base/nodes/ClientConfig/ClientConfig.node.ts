import { IExecuteFunctions } from 'n8n-core';
import {
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	FidesClientConfig,
	FidesAuthentication,
	NodeHelpers,
	FidesNodeConfig,
	FidesNodeConfigExecutionData,
} from 'n8n-workflow';

interface IOptionData {
	name: string;
	displayName: string;
}

interface IOptionDataParameters {
	[key: string]: IOptionData;
}

export class ClientConfig implements INodeType {
	description: INodeTypeDescription = {
		documentationUrl:
			'https://ethyca.github.io/fides/2.0.0/saas_connectors/saas_config/#client-config',
		displayName: 'Client Config',
		name: 'clientConfig',
		icon: 'file:ClientConfig.svg',
		group: ['input'],
		version: [1, 2],
		subtitle: '={{$parameter["authentication"]}} authentication',
		description: 'Client configuration',
		defaults: {
			name: 'Client Config',
			color: '#2200DD',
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
				displayName: 'Protocol',
				name: 'protocol',
				type: 'string',
				default: 'https',
				placeholder: 'https',
				description: 'The protocol to use in requests made to the host',
				required: true,
			},
			{
				displayName: 'Host',
				name: 'host',
				type: 'string',
				default: '',
				placeholder: '<domain>',
				description:
					'The host address that the connector will access. This should be a reference to a Connector Param.',
				required: true,
			},
			{
				displayName: 'Authentication',
				name: 'authentication',
				noDataExpression: true,
				type: 'options',
				options: [
					{
						name: 'Basic',
						value: 'basic',
					},
					{
						name: 'Bearer',
						value: 'bearer',
					},
				],
				default: 'basic',
				description:
					'The type of authentication that will be used in requests made by this connector',
			},
			{
				displayName: 'Username',
				name: 'username',
				type: 'string',
				default: '',
				placeholder: '<username>',
				required: true,
				displayOptions: {
					show: {
						authentication: ['basic'],
					},
				},
				description:
					'Username to be provided in Basic authentication. This should be a reference to a Connector Param.',
			},
			{
				displayName: 'Password',
				name: 'password',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				placeholder: '<password>',
				required: true,
				displayOptions: {
					show: {
						authentication: ['basic'],
					},
				},
				description:
					'Password to be provided in Basic authentication. This should be a reference to a Connector Param.',
			},
			{
				displayName: 'Token',
				name: 'token',
				type: 'string',
				default: '',
				placeholder: '<bearer_token>',
				required: true,
				displayOptions: {
					show: {
						authentication: ['bearer'],
					},
				},
				description:
					'Bearer token to be used in Bearer authentication. This should be a reference to a Connector Param.',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		let returnItems: INodeExecutionData[] = [];

		const authentication_param = this.getNodeParameter('authentication', 0) as string;
		let auth: FidesAuthentication = {};
		if (authentication_param == 'basic') {
			auth.basicAuth = {
				username: this.getNodeParameter('username', 0) as string,
				password: this.getNodeParameter('password', 0) as string,
			};
		} else if (authentication_param == 'bearer') {
			auth.bearerAuth = {
				token: this.getNodeParameter('token', 0) as string,
			};
		}

		let clientConfig: FidesClientConfig = {
			protocol: this.getNodeParameter('protocol', 0) as string,
			host: this.getNodeParameter('host', 0) as string,
			authentication: auth,
			fidesClientConfig: true,
		};

		let nodeConfig: FidesNodeConfig = {
			clientConfig,
		};

		const newItem: FidesNodeConfigExecutionData = {
			json: {},
			fidesNodeConfig: nodeConfig,
		};
		returnItems.push(newItem);
		return this.prepareOutputData(returnItems);
	}
}
