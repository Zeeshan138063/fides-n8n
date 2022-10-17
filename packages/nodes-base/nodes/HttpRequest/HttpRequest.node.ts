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
	instanceOfNodeConfigExecutionData
} from 'n8n-workflow';

import { OptionsWithUri } from 'request';
import { replaceNullValues } from './GenericFunctions';

interface OptionData {
	name: string;
	displayName: string;
}

interface OptionDataParamters {
	[key: string]: OptionData;
}

export class HttpRequest implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'HTTP Request',
		name: 'httpRequest',
		icon: 'fa:at',
		group: ['input'],
		version: [1, 2],
		subtitle: '={{$parameter["requestMethod"] + ": " + $parameter["url"]}}',
		description: 'Makes an HTTP request and returns the response data',
		defaults: {
			name: 'HTTP Request',
			color: '#2200DD',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			// ----------------------------------
			//            v2 creds
			// ----------------------------------
			{
				name: 'httpBasicAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['httpBasicAuth'],
						'@version': [2],
					},
				},
			},
			{
				name: 'httpDigestAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['httpDigestAuth'],
						'@version': [2],
					},
				},
			},
			{
				name: 'httpHeaderAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['httpHeaderAuth'],
						'@version': [2],
					},
				},
			},
			{
				name: 'httpQueryAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['httpQueryAuth'],
						'@version': [2],
					},
				},
			},
			{
				name: 'oAuth1Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth1Api'],
						'@version': [2],
					},
				},
			},
			{
				name: 'oAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2Api'],
						'@version': [2],
					},
				},
			},
			// ----------------------------------
			//            v1 creds
			// ----------------------------------
			{
				name: 'httpBasicAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['basicAuth'],
						'@version': [1],
					},
				},
			},
			{
				name: 'httpDigestAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['digestAuth'],
						'@version': [1],
					},
				},
			},
			{
				name: 'httpHeaderAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['headerAuth'],
						'@version': [1],
					},
				},
			},
			{
				name: 'httpQueryAuth',
				required: true,
				displayOptions: {
					show: {
						authentication: ['queryAuth'],
						'@version': [1],
					},
				},
			},
			{
				name: 'oAuth1Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth1'],
						'@version': [1],
					},
				},
			},
			{
				name: 'oAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
					},
				},
			},
		],
		properties: [
			// ----------------------------------
			//           v2 params
			// ----------------------------------
			{
				displayName: 'Authentication',
				name: 'authentication',
				noDataExpression: true,
				type: 'options',
				required: true,
				options: [
					{
						name: 'None',
						value: 'none',
					},
					{
						name: 'Predefined Credential Type',
						value: 'predefinedCredentialType',
						description:
							"We've already implemented auth for many services so that you don't have to set it up manually",
					},
					{
						name: 'Generic Credential Type',
						value: 'genericCredentialType',
						description: 'Fully customizable. Choose between basic, header, OAuth2, etc.',
					},
				],
				default: 'none',
				displayOptions: {
					show: {
						'@version': [2],
					},
				},
			},
			{
				displayName: 'Credential Type',
				name: 'nodeCredentialType',
				type: 'credentialsSelect',
				noDataExpression: true,
				required: true,
				default: '',
				credentialTypes: ['extends:oAuth2Api', 'extends:oAuth1Api', 'has:authenticate'],
				displayOptions: {
					show: {
						authentication: ['predefinedCredentialType'],
						'@version': [2],
					},
				},
			},
			{
				displayName: 'Generic Auth Type',
				name: 'genericAuthType',
				type: 'credentialsSelect',
				required: true,
				default: '',
				credentialTypes: ['has:genericAuth'],
				displayOptions: {
					show: {
						authentication: ['genericCredentialType'],
						'@version': [2],
					},
				},
			},

			// ----------------------------------
			//           v1 params
			// ----------------------------------
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{
						name: 'Basic Auth',
						value: 'basicAuth',
					},
					{
						name: 'Digest Auth',
						value: 'digestAuth',
					},
					{
						name: 'Header Auth',
						value: 'headerAuth',
					},
					{
						name: 'None',
						value: 'none',
					},
					{
						name: 'OAuth1',
						value: 'oAuth1',
					},
					{
						name: 'OAuth2',
						value: 'oAuth2',
					},
					{
						name: 'Query Auth',
						value: 'queryAuth',
					},
				],
				default: 'none',
				description: 'The way to authenticate',
				displayOptions: {
					show: {
						'@version': [1],
					},
				},
			},

			// ----------------------------------
			//        versionless params
			// ----------------------------------
			{
				displayName: 'Request Method',
				name: 'requestMethod',
				type: 'options',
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
				description: 'The URL path to make the request to. This value is appended to the base `host` configured in the workspace\'s Client Config node',
				required: true,
			},
			{
				displayName: 'Ignore SSL Issues',
				name: 'allowUnauthorizedCerts',
				type: 'boolean',
				default: false,
				// eslint-disable-next-line n8n-nodes-base/node-param-description-wrong-for-ignore-ssl-issues
				description:
					'Whether to download the response even if SSL certificate validation is not possible',
			},
			{
				displayName: 'Response Format',
				name: 'responseFormat',
				type: 'options',
				options: [
					{
						name: 'File',
						value: 'file',
					},
					{
						name: 'JSON',
						value: 'json',
					},
					{
						name: 'String',
						value: 'string',
					},
				],
				default: 'json',
				description: 'The format in which the data gets returned from the URL',
			},
			{
				displayName: 'Property Name',
				name: 'dataPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				displayOptions: {
					show: {
						responseFormat: ['string'],
					},
				},
				description: 'Name of the property to which to write the response data',
			},
			{
				displayName: 'Binary Property',
				name: 'dataPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				displayOptions: {
					show: {
						responseFormat: ['file'],
					},
				},
				description: 'Name of the binary property to which to write the data of the read file',
			},

			{
				displayName: 'JSON/RAW Parameters',
				name: 'jsonParameters',
				type: 'boolean',
				default: false,
				description:
					'Whether the query and/or body parameter should be set via the value-key pair UI or JSON/RAW',
			},

			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Batch Interval',
						name: 'batchInterval',
						type: 'number',
						typeOptions: {
							minValue: 0,
						},
						default: 1000,
						description: 'Time (in milliseconds) between each batch of requests. 0 for disabled.',
					},
					{
						displayName: 'Batch Size',
						name: 'batchSize',
						type: 'number',
						typeOptions: {
							minValue: -1,
						},
						default: 50,
						description:
							'Input will be split in batches to throttle requests. -1 for disabled. 0 will be treated as 1.',
					},
					{
						displayName: 'Body Content Type',
						name: 'bodyContentType',
						type: 'options',
						displayOptions: {
							show: {
								'/requestMethod': ['PATCH', 'POST', 'PUT'],
							},
						},
						options: [
							{
								name: 'JSON',
								value: 'json',
							},
							{
								name: 'RAW/Custom',
								value: 'raw',
							},
							{
								name: 'Form-Data Multipart',
								value: 'multipart-form-data',
							},
							{
								name: 'Form Urlencoded',
								value: 'form-urlencoded',
							},
						],
						default: 'json',
						description: 'Content-Type to use to send body parameters',
					},
					{
						displayName: 'Full Response',
						name: 'fullResponse',
						type: 'boolean',
						default: false,
						description: 'Whether to return the full reponse data instead of only the body',
					},
					{
						displayName: 'Follow All Redirects',
						name: 'followAllRedirects',
						type: 'boolean',
						default: false,
						description: 'Whether to follow non-GET HTTP 3xx redirects',
					},
					{
						displayName: 'Follow GET Redirect',
						name: 'followRedirect',
						type: 'boolean',
						default: true,
						description: 'Whether to follow GET HTTP 3xx redirects',
					},
					{
						displayName: 'Ignore Response Code',
						name: 'ignoreResponseCode',
						type: 'boolean',
						default: false,
						description: 'Whether to succeeds also when status code is not 2xx',
					},
					{
						displayName: 'MIME Type',
						name: 'bodyContentCustomMimeType',
						type: 'string',
						default: '',
						placeholder: 'text/xml',
						description: 'Specify the mime type for raw/custom body type',
						displayOptions: {
							show: {
								'/requestMethod': ['PATCH', 'POST', 'PUT'],
							},
						},
					},
					{
						displayName: 'Proxy',
						name: 'proxy',
						type: 'string',
						default: '',
						placeholder: 'http://myproxy:3128',
						description: 'HTTP proxy to use',
					},
					{
						displayName: 'Split Into Items',
						name: 'splitIntoItems',
						type: 'boolean',
						default: false,
						description: 'Whether to output each element of an array as own item',
						displayOptions: {
							show: {
								'/responseFormat': ['json'],
							},
						},
					},
					{
						displayName: 'Timeout',
						name: 'timeout',
						type: 'number',
						typeOptions: {
							minValue: 1,
						},
						default: 10000,
						description:
							'Time in ms to wait for the server to send response headers (and start the response body) before aborting the request',
					},
					{
						displayName: 'Use Querystring',
						name: 'useQueryString',
						type: 'boolean',
						default: false,
						description:
							'Whether you need arrays to be serialized as foo=bar&foo=baz instead of the default foo[0]=bar&foo[1]=baz',
					},
				],
			},

			// Body Parameter
			{
				displayName: 'Send Binary Data',
				name: 'sendBinaryData',
				type: 'boolean',
				displayOptions: {
					show: {
						// TODO: Make it possible to use dot-notation
						// 'options.bodyContentType': [
						// 	'raw',
						// ],
						jsonParameters: [true],
						requestMethod: ['PATCH', 'POST', 'PUT'],
					},
				},
				default: false,
				description: 'Whether binary data should be send as body',
			},
			{
				displayName: 'Binary Property',
				name: 'binaryPropertyName',
				type: 'string',
				required: true,
				default: 'data',
				displayOptions: {
					hide: {
						sendBinaryData: [false],
					},
					show: {
						jsonParameters: [true],
						requestMethod: ['PATCH', 'POST', 'PUT'],
					},
				},
				description:
					'Name of the binary property which contains the data for the file to be uploaded. For Form-Data Multipart, they can be provided in the format: <code>"sendKey1:binaryProperty1,sendKey2:binaryProperty2</code>',
			},
			{
				displayName: 'Body Parameters',
				name: 'bodyParametersJson',
				type: 'json',
				displayOptions: {
					hide: {
						sendBinaryData: [true],
					},
					show: {
						jsonParameters: [true],
						requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
					},
				},
				default: '',
				description: 'Body parameters as JSON or RAW',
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
						jsonParameters: [false],
						requestMethod: ['PATCH', 'POST', 'PUT', 'DELETE'],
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

			// Header Parameters
			{
				displayName: 'Headers',
				name: 'headerParametersJson',
				type: 'json',
				displayOptions: {
					show: {
						jsonParameters: [true],
					},
				},
				default: '',
				description: 'Header parameters as JSON or RAW',
			},
			{
				displayName: 'Headers',
				name: 'headerParametersUi',
				placeholder: 'Add Header',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				displayOptions: {
					show: {
						jsonParameters: [false],
					},
				},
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

			// Query Parameter
			{
				displayName: 'Query Parameters',
				name: 'queryParametersJson',
				type: 'json',
				displayOptions: {
					show: {
						jsonParameters: [true],
					},
				},
				default: '',
				description: 'Query parameters as JSON (flat object)',
			},
			{
				displayName: 'Query Parameters',
				name: 'queryParametersUi',
				placeholder: 'Add Parameter',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				displayOptions: {
					show: {
						jsonParameters: [false],
					},
				},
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
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const nodeConfigExecData: FidesNodeConfigExecutionData = NodeHelpers.getFidesNodeConfigExecutionData(items, this.getNode())
		const nodeConfig = nodeConfigExecData.fidesNodeConfig
		const fullReponseProperties = ['body', 'headers', 'statusCode', 'statusMessage'];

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
			if (instanceOfNodeConfigExecutionData(items[itemIndex])){
				// if the base config node is not our only input node
				// then don't use it for processing, since we have other input data
				// and we don't want the config node to get mixed up with that data.
				if (items.length > 1){
					items.splice(itemIndex)
					continue;
				}

				// if, however, the base config node is the only input node,
				// then we don't remove it, since it's effectively our "seed"/start node,
				// and it will be used to issue a single HTTP request as a starting point.

			}
			const requestMethod = this.getNodeParameter('requestMethod', itemIndex) as string;
			const path = this.getNodeParameter('path', itemIndex) as string;
			const url = ( nodeConfig.clientConfig.protocol + "://" + nodeConfig.clientConfig.host + path)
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



			//assume response format is JSON for Fides SaaS use case
			requestOptions.json = true;


			// Add credentials if any are set
			if (nodeConfig.clientConfig.authentication.basicAuth){
				requestOptions.auth = {
					user: nodeConfig.clientConfig.authentication.basicAuth.username,
					pass: nodeConfig.clientConfig.authentication.basicAuth.password,
				};
			}
			if (nodeConfig.clientConfig.authentication.bearerAuth){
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
					console.log(requestOptions)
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

			if (Array.isArray(response)) {
				response.forEach((item) =>
					returnItems.push({
						json: item,
						pairedItem: {
							item: itemIndex,
						},
					}),
				);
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
		returnItems.push(nodeConfigExecData)

		return this.prepareOutputData(returnItems);
	}
}
