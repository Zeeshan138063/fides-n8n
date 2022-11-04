import { IExecuteFunctions } from 'n8n-core';
import {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeApiError,
	NodeOperationError,
	NodeHelpers,
	FidesNodeConfigExecutionData,
	instanceOfNodeConfigExecutionData,
	INodeProperties,
} from 'n8n-workflow';

import { OptionsWithUri } from 'request';
import { filterValue, replaceNullValues } from './GenericFunctions';

interface IOptionData {
	name: string;
	displayName: string;
}

interface IOptionDataParameters {
	[key: string]: IOptionData;
}

let props: INodeProperties[] = [
	// ----------------------------------
	//        versionless params
	// ----------------------------------
	// read params
	{
		displayName: 'Request Method',
		name: 'requestMethod',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'DELETE',
				value: 'DELETE',
			},
			{
				name: 'GET',
				value: 'GET',
			},
			{
				name: 'HEAD',
				value: 'HEAD',
			},
			{
				name: 'OPTIONS',
				value: 'OPTIONS',
			},
			{
				name: 'PATCH',
				value: 'PATCH',
			},
			{
				name: 'POST',
				value: 'POST',
			},
			{
				name: 'PUT',
				value: 'PUT',
			},
		],
		default: 'GET',
		description: 'The request method to use',
	},
	{
		displayName: 'Path',
		name: 'path',
		type: 'string',
		default: '',
		placeholder: '/url_path',
		description:
			"The URL path to make the request to. This value is appended to the base `host` configured in the workspace's Client Config node.",
		required: true,
	},
	{
		displayName: 'Raw Body?',
		name: 'bodyRaw',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		description:
			'Whether the body parameter should be set via the value-key pair UI or as a raw string value',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
			},
		},
	},
	{
		displayName: 'Body Parameters',
		name: 'bodyParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [false],
			},
		},
		description: 'The body parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Data Path',
		name: 'dataPath',
		type: 'string',
		noDataExpression: true,
		default: '',
		placeholder: '',
		description: 'Dot delimited JSON path to extract data from response body',
	},
	{
		displayName: 'Is Test Request',
		name: 'testRequest',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		placeholder: '',
		description: 'Whether the node is a test request node',
	},
	{
		displayName: 'Ignore Errors',
		name: 'ignoreErrors',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		placeholder: '',
		description: 'Whether errors should be ignored when running the HTTP request in graph traversal',
	},
	{
		displayName: 'Body - Raw',
		name: 'bodyParametersRaw',
		type: 'json',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [true],
			},
		},
		default: '',
		description: 'Body as a raw string',
	},
	{
		displayName: 'Headers',
		name: 'headerParametersUi',
		placeholder: 'Add Header',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The headers to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Header',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the header',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to set for the header',
					},
				],
			},
		],
	},
	{
		displayName: 'Query Parameters',
		name: 'queryParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The query parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Postprocessors',
		name: 'postprocessors',
		placeholder: 'Add Postprocessor',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The postprocessors to use to process the HTTP response data',
		default: {},
		options: [
			{
				name: 'postprocessor',
				displayName: 'Postprocessor',
				values: [
					{
						displayName: 'Strategy',
						name: 'strategy',
						type: 'options',
						noDataExpression: true,
						options: [
							{
								name: 'Filter',
								value: 'Filter',
							},
						],
						default: 'Filter',
						description: 'Postprocessing strategy to use',
					},
					{
						displayName: 'Field',
						name: 'field',
						type: 'string',
						noDataExpression: true,
						default: '',
						description: 'Field to filter on',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to filter',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Exact Match',
						name: 'exact',
						type: 'boolean',
						default: true,
						noDataExpression: true,
						description:
							'Whether the value must match the field exactly, or just be contained within the field',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Case Sensitive',
						name: 'case_sensitive',
						type: 'boolean',
						noDataExpression: true,
						default: true,
						description: "Whether the value case must match the field's",
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
				],
			},
		],
	},
	// Update params
	{
		displayName: 'Request Method',
		name: 'update_requestMethod',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'DELETE',
				value: 'DELETE',
			},
			{
				name: 'GET',
				value: 'GET',
			},
			{
				name: 'HEAD',
				value: 'HEAD',
			},
			{
				name: 'OPTIONS',
				value: 'OPTIONS',
			},
			{
				name: 'PATCH',
				value: 'PATCH',
			},
			{
				name: 'POST',
				value: 'POST',
			},
			{
				name: 'PUT',
				value: 'PUT',
			},
		],
		default: 'GET',
		description: 'The request method to use',
	},
	{
		displayName: 'Path',
		name: 'update_path',
		type: 'string',
		default: '',
		placeholder: '/url_path',
		description:
			"The URL path to make the request to. This value is appended to the base `host` configured in the workspace's Client Config node.",
	},
	{
		displayName: 'Raw Body?',
		name: 'update_bodyRaw',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		description:
			'Whether the body parameter should be set via the value-key pair UI or as a raw string value',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
			},
		},
	},
	{
		displayName: 'Body Parameters',
		name: 'update_bodyParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [false],
			},
		},
		description: 'The body parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Data Path',
		name: 'update_dataPath',
		type: 'string',
		noDataExpression: true,
		default: '',
		placeholder: '',
		description: 'Dot delimited JSON path to extract data from response body',
	},
	{
		displayName: 'Ignore Errors',
		name: 'update_ignoreErrors',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		placeholder: '',
		description: 'Whether errors should be ignored when running the HTTP request in graph traversal',
	},
	{
		displayName: 'Body - Raw',
		name: 'update_bodyParametersRaw',
		type: 'json',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [true],
			},
		},
		default: '',
		description: 'Body as a raw string',
	},

	{
		displayName: 'Headers',
		name: 'update_headerParametersUi',
		placeholder: 'Add Header',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The headers to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Header',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the header',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to set for the header',
					},
				],
			},
		],
	},

	{
		displayName: 'Query Parameters',
		name: 'update_queryParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The query parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Postprocessors',
		name: 'update_postprocessors',
		placeholder: 'Add Postprocessor',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The postprocessors to use to process the HTTP response data',
		default: {},
		options: [
			{
				name: 'postprocessor',
				displayName: 'Postprocessor',
				values: [
					{
						displayName: 'Strategy',
						name: 'strategy',
						type: 'options',
						noDataExpression: true,
						options: [
							{
								name: 'Filter',
								value: 'Filter',
							},
						],
						default: 'Filter',
						description: 'Postprocessing strategy to use',
					},
					{
						displayName: 'Field',
						name: 'field',
						type: 'string',
						noDataExpression: true,
						default: '',
						description: 'Field to filter on',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to filter',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Exact Match',
						name: 'exact',
						type: 'boolean',
						default: true,
						noDataExpression: true,
						description:
							'Whether the value must match the field exactly, or just be contained within the field',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Case Sensitive',
						name: 'case_sensitive',
						type: 'boolean',
						noDataExpression: true,
						default: true,
						description: "Whether the value case must match the field's",
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
				],
			},
		],
	},
	// delete params
	{
		displayName: 'Request Method',
		name: 'delete_requestMethod',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'DELETE',
				value: 'DELETE',
			},
			{
				name: 'GET',
				value: 'GET',
			},
			{
				name: 'HEAD',
				value: 'HEAD',
			},
			{
				name: 'OPTIONS',
				value: 'OPTIONS',
			},
			{
				name: 'PATCH',
				value: 'PATCH',
			},
			{
				name: 'POST',
				value: 'POST',
			},
			{
				name: 'PUT',
				value: 'PUT',
			},
		],
		default: 'GET',
		description: 'The request method to use',
	},
	{
		displayName: 'Path',
		name: 'delete_path',
		type: 'string',
		default: '',
		placeholder: '/url_path',
		description:
			"The URL path to make the request to. This value is appended to the base `host` configured in the workspace's Client Config node.",
	},
	{
		displayName: 'Raw Body?',
		name: 'delete_bodyRaw',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		description:
			'Whether the body parameter should be set via the value-key pair UI or as a raw string value',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
			},
		},
	},
	{
		displayName: 'Body Parameters',
		name: 'delete_bodyParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [false],
			},
		},
		description: 'The body parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Data Path',
		name: 'delete_dataPath',
		type: 'string',
		noDataExpression: true,
		default: '',
		placeholder: '',
		description: 'Dot delimited JSON path to extract data from response body',
	},
	{
		displayName: 'Ignore Errors',
		name: 'delete_ignoreErrors',
		type: 'boolean',
		noDataExpression: true,
		default: false,
		placeholder: '',
		description: 'Whether errors should be ignored when running the HTTP request in graph traversal',
	},
	{
		displayName: 'Body - Raw',
		name: 'delete_bodyParametersRaw',
		type: 'json',
		displayOptions: {
			show: {
				requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
				bodyRaw: [true],
			},
		},
		default: '',
		description: 'Body as a raw string',
	},

	{
		displayName: 'Headers',
		name: 'delete_headerParametersUi',
		placeholder: 'Add Header',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The headers to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Header',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the header',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to set for the header',
					},
				],
			},
		],
	},

	{
		displayName: 'Query Parameters',
		name: 'delete_queryParametersUi',
		placeholder: 'Add Parameter',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The query parameter to send',
		default: {},
		options: [
			{
				name: 'parameter',
				displayName: 'Parameter',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Name of the parameter',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value of the parameter',
					},
				],
			},
		],
	},
	{
		displayName: 'Postprocessors',
		name: 'delete_postprocessors',
		placeholder: 'Add Postprocessor',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {},
		description: 'The postprocessors to use to process the HTTP response data',
		default: {},
		options: [
			{
				name: 'postprocessor',
				displayName: 'Postprocessor',
				values: [
					{
						displayName: 'Strategy',
						name: 'strategy',
						type: 'options',
						noDataExpression: true,
						options: [
							{
								name: 'Filter',
								value: 'Filter',
							},
						],
						default: 'Filter',
						description: 'Postprocessing strategy to use',
					},
					{
						displayName: 'Field',
						name: 'field',
						type: 'string',
						noDataExpression: true,
						default: '',
						description: 'Field to filter on',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Value to filter',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Exact Match',
						name: 'exact',
						type: 'boolean',
						default: true,
						noDataExpression: true,
						description:
							'Whether the value must match the field exactly, or just be contained within the field',
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
					{
						displayName: 'Case Sensitive',
						name: 'case_sensitive',
						type: 'boolean',
						noDataExpression: true,
						default: true,
						description: "Whether the value case must match the field's",
						displayOptions: {
							show: {
								strategy: ['Filter'],
							},
						},
					},
				],
			},
		],
	},
];

export class HttpRequest implements INodeType {
	description: INodeTypeDescription = {
		documentationUrl: 'https://ethyca.github.io/fides/2.0.0/saas_connectors/saas_config/#endpoints',
		displayName: 'Endpoint',
		name: 'httpRequest',
		icon: 'fa:at',
		group: ['input'],
		version: [1, 2],
		subtitle: '',
		description: 'Makes an HTTP request to the specified endpoint and returns the response data',
		defaults: {
			name: 'Endpoint',
			color: '#2200DD',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [],
		properties: props,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();

		// for now, this is just to show that we can get the workflow param data
		console.log(this.getWorkflowDataProxy(0).$fidesParameter);

		const nodeConfigExecData: FidesNodeConfigExecutionData =
			NodeHelpers.getFidesNodeConfigExecutionData(items, this.getNode());
		const nodeConfig = nodeConfigExecData.fidesNodeConfig;

		let requestOptions: OptionsWithUri;
		let setUiParameter: IDataObject;

		const uiParameters: IDataObject = {
			bodyParametersUi: 'body',
			headerParametersUi: 'headers',
			queryParametersUi: 'qs',
		};

		let returnItems: INodeExecutionData[] = [];
		const requestPromises = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			if (instanceOfNodeConfigExecutionData(items[itemIndex])) {
				// if the base config node is not our only input node
				// then don't use it for processing, since we have other input data
				// and we don't want the config node to get mixed up with that data.
				if (items.length > 1) {
					items.splice(itemIndex);
					continue;
				}

				// if, however, the base config node is the only input node,
				// then we don't remove it, since it's effectively our "seed"/start node,
				// and it will be used to issue a single HTTP request as a starting point.
			}
			const requestMethod = this.getNodeParameter('requestMethod', itemIndex) as string;
			const path = this.getNodeParameter('path', itemIndex) as string;
			const url = nodeConfig.clientConfig.protocol + '://' + nodeConfig.clientConfig.host + path;
			requestOptions = {
				headers: {},
				method: requestMethod,
				uri: url,
				gzip: true,
				rejectUnauthorized: !this.getNodeParameter(
					'allowUnauthorizedCerts',
					itemIndex,
					false,
				) as boolean,
			};

			// Parameters are defined in UI - as simple key/value pairs
			// For now, this is all we allow for in Fides SaaS use case
			// we may need to revisit this assumption when we handle erasure requests
			// as they may need to leverage more dynamic request bodies
			let optionName: string;
			for (const parameterName of Object.keys(uiParameters)) {
				setUiParameter = this.getNodeParameter(parameterName, itemIndex, {}) as IDataObject;
				optionName = uiParameters[parameterName] as string;
				if (setUiParameter.parameter !== undefined) {
					// @ts-ignore
					requestOptions[optionName] = {};
					for (const parameterData of setUiParameter!.parameter as IDataObject[]) {
						const parameterDataName = parameterData!.name as string;
						const newValue = parameterData!.value;
						if (optionName === 'qs') {
							const computeNewValue = (oldValue: unknown) => {
								if (typeof oldValue === 'string') {
									return [oldValue, newValue];
								} else if (Array.isArray(oldValue)) {
									return [...oldValue, newValue];
								} else {
									return newValue;
								}
							};
							requestOptions[optionName][parameterDataName] = computeNewValue(
								requestOptions[optionName][parameterDataName],
							);
						} else if (optionName === 'headers') {
							// @ts-ignore
							requestOptions[optionName][parameterDataName.toString().toLowerCase()] = newValue;
						} else {
							// @ts-ignore
							requestOptions[optionName][parameterDataName] = newValue;
						}
					}
				}
			}

			const rawBodyParams = this.getNodeParameter('bodyParametersRaw', itemIndex, '') as string;
			const bodyRaw = this.getNodeParameter('bodyRaw', itemIndex, false);
			if (rawBodyParams) {
				if (!bodyRaw) {
					throw new NodeOperationError(
						this.getNode(),
						'Errored state - you cannot pass raw body params if the body raw flag is false!',
						{ itemIndex },
					);
				}
				requestOptions['body'] = rawBodyParams;
			}

			//assume response format is JSON for Fides SaaS use case
			requestOptions.json = true;

			// Add credentials if any are set
			if (nodeConfig.clientConfig.authentication.basicAuth) {
				requestOptions.auth = {
					user: nodeConfig.clientConfig.authentication.basicAuth.username,
					pass: nodeConfig.clientConfig.authentication.basicAuth.password,
				};
			}
			if (nodeConfig.clientConfig.authentication.bearerAuth) {
				requestOptions.auth = {
					bearer: nodeConfig.clientConfig.authentication.bearerAuth.token,
				};
			}

			if (requestOptions.headers!['accept'] === undefined) {
				// for fides SaaS connectors, we assume that response type is JSON
				// so if no 'accept' header has been explicitly set, then set it appropriately
				requestOptions.headers!['accept'] = 'application/json,text/*;q=0.99';
			}

			try {
				let sendRequest: any = requestOptions; // tslint:disable-line:no-any
				// Protect browser from sending large binary data
				if (Buffer.isBuffer(sendRequest.body) && sendRequest.body.length > 250000) {
					sendRequest = {
						...requestOptions,
						body: `Binary data got replaced with this text. Original was a Buffer with a size of ${requestOptions.body.length} byte.`,
					};
				}
				this.sendMessageToUI(sendRequest);
			} catch (e) {}

			if (
				// authentication === 'genericCredentialType' ||
				// authentication === 'none' ||
				// nodeVersion === 1
				true
			) {
				/* if (oAuth1Api) {
					const requestOAuth1 = this.helpers.requestOAuth1.call(this, 'oAuth1Api', requestOptions);
					requestOAuth1.catch(() => {});
					requestPromises.push(requestOAuth1);
				} else if (oAuth2Api) {
					const requestOAuth2 = this.helpers.requestOAuth2.call(this, 'oAuth2Api', requestOptions, {
						tokenType: 'Bearer',
					});
					requestOAuth2.catch(() => {});
					requestPromises.push(requestOAuth2);
				} else { */
				// bearerAuth, queryAuth, headerAuth, digestAuth, none
				const request = this.helpers.request(requestOptions);
				request.catch(() => {});
				requestPromises.push(request);
				// }
			} /* else if (authentication === 'predefinedCredentialType' && nodeCredentialType) {
				const oAuth2Options: { [credentialType: string]: IOAuth2Options } = {
					clickUpOAuth2Api: {
						keepBearer: false,
						tokenType: 'Bearer',
					},
					slackOAuth2Api: {
						tokenType: 'Bearer',
						property: 'authed_user.access_token',
					},
					raindropOAuth2Api: {
						includeCredentialsOnRefreshOnBody: true,
					},
					boxOAuth2Api: {
						includeCredentialsOnRefreshOnBody: true,
					},
					shopifyOAuth2Api: {
						tokenType: 'Bearer',
						keyToIncludeInAccessTokenHeader: 'X-Shopify-Access-Token',
					},
				};

				const additionalOAuth2Options = oAuth2Options[nodeCredentialType];

				// service-specific cred: OAuth1, OAuth2, plain
				const requestWithAuthentication = this.helpers.requestWithAuthentication.call(
						this,
						nodeCredentialType,
						requestOptions,
						additionalOAuth2Options && { oauth2: additionalOAuth2Options },
					);
					requestWithAuthentication.catch(() => {});
					requestPromises.push(requestWithAuthentication);
			} */
		}

		// @ts-ignore
		const promisesResponses = await Promise.allSettled(requestPromises);

		let response: any; // tslint:disable-line:no-any
		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			// @ts-ignore
			response = promisesResponses.shift();

			if (response!.status !== 'fulfilled') {
				if (this.continueOnFail() !== true) {
					// throw error;
					throw new NodeApiError(this.getNode(), response);
				} else {
					// Return the actual reason as error
					returnItems.push({
						json: {
							error: response.reason,
						},
						pairedItem: {
							item: itemIndex,
						},
					});
					continue;
				}
			}

			response = response.value;

			const options = this.getNodeParameter('options', itemIndex, {}) as IDataObject;
			// const url = this.getNodeParameter('url', itemIndex) as string;

			// responseFormat: 'json'
			// this is assumed for fides SaaS connector use case
			if (typeof response === 'string') {
				try {
					response = JSON.parse(response);
				} catch (error) {
					throw new NodeOperationError(
						this.getNode(),
						'Response body is not valid JSON. Change "Response Format" to "String"',
						{ itemIndex },
					);
				}
			}

			const dataPath = this.getNodeParameter('dataPath', itemIndex) as string;
			if (dataPath) {
				const splitDataPath = dataPath.split('.');
				for (const nextKey of splitDataPath) {
					response = response[nextKey];
				}
			}

			const postProcessorParam = this.getNodeParameter(
				'postprocessors',
				itemIndex,
				undefined,
			) as IDataObject;
			const postProcessors = postProcessorParam!.postprocessor as IDataObject[];
			const filters = postProcessors ? postProcessors.filter((pp) => pp.strategy === 'Filter') : [];

			if (Array.isArray(response)) {
				response.forEach((item) => {
					if (filterValue(item, filters)) {
						returnItems.push({
							json: item,
							pairedItem: {
								item: itemIndex,
							},
						});
					}
				});
			} else {
				returnItems.push({
					json: response,
					pairedItem: {
						item: itemIndex,
					},
				});
			}
		}

		returnItems = returnItems.map(replaceNullValues);

		// push our config node to the results array
		// since it needs to be passed along to downstream nodes
		// we put it at the END of the array, though, as it is
		// not a "proper" piece of data, and the first element of the array has more UI impact
		returnItems.push(nodeConfigExecData);

		return this.prepareOutputData(returnItems);
	}
}
