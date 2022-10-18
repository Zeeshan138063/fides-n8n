import { IExecuteFunctions } from 'n8n-core';
import {
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	FidesClientConfig,
	FidesAuthentication,
	NodeHelpers,
	FidesConnectorParams,
	FidesNodeConfig,
	FidesNodeConfigExecutionData,
} from 'n8n-workflow';

interface OptionData {
	name: string;
	displayName: string;
}

interface OptionDataParamters {
	[key: string]: OptionData;
}

export class ClientConfig implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Client Config',
		name: 'clientConfig',
		icon: 'fa:at',
		group: ['input'],
		version: [1, 2],
		subtitle: '={{$parameter["requestMethod"] + ": " + $parameter["url"]}}',
		description: 'Client configuration',
		defaults: {
			name: 'Client Config',
			color: '#2200DD',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
		],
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
				description: 'The host address that the connector will access. This should be a reference to a Connector Param.',
				required: true,
			},
			{
				displayName: 'Authentication',
				name: 'authentication',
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
				description: 'The type of authentication that will be used in requests made by this connector',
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
				description: 'Username to be provided in Basic authentication. This should be a reference to a Connector Param.',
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
				description: 'Password to be provided in Basic authentication. This should be a reference to a Connector Param.',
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
				description: 'Bearer token to be used in Bearer authentication. This should be a reference to a Connector Param.',
			}
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		let returnItems: INodeExecutionData[] = [];
		console.log(this.getInputData())
		// this is a dumb temporary workaround for now, since we don't have connector params in our framework yet
		let connectorParamsMocked: FidesConnectorParams = {
			params: [],
			fidesConnectorParams: true
		}
		this.getInputData().push({
			"json": connectorParamsMocked
		})

		let connectorParams: FidesConnectorParams = NodeHelpers.getConnectorParams(this.getInputData(), this.getNode())

		const authentication_param = this.getNodeParameter('authentication', 0) as string
		let auth: FidesAuthentication = {}
		if (authentication_param == 'basic'){
			auth.basicAuth = {
				"username": this.getNodeParameter('username', 0) as string,
				"password": this.getNodeParameter('password', 0) as string,
			}
		} else if (authentication_param == 'bearer'){
			auth.bearerAuth = {
				"token": this.getNodeParameter('token', 0) as string,
			}
		}

		let clientConfig: FidesClientConfig = {
			"protocol": this.getNodeParameter('protocol', 0) as string,
			"host": this.getNodeParameter('host', 0) as string,
			"authentication": auth,
			fidesClientConfig: true,
		}

		let nodeConfig: FidesNodeConfig = {
			connectorParams,
			clientConfig,
		}

		const newItem: FidesNodeConfigExecutionData = {
			json: {},
			fidesNodeConfig: nodeConfig,
		};
		returnItems.push(newItem)
		return this.prepareOutputData(returnItems);
	}
}
