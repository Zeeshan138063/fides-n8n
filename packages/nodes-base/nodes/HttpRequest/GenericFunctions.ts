import { IDataObject, INodeExecutionData } from 'n8n-workflow';

export const replaceNullValues = (item: INodeExecutionData) => {
	if (item.json === null) {
		item.json = {};
	}
	return item;
};

export const filterValue = (item: any, filters: IDataObject[]): boolean => {
	for (const filter of filters){
		const field = filter.field as string
		let value = filter.value as string
		if (!filter.case_sensitive) {
			value = value.toLowerCase();
		}
		const item_val = item[field] ? filter.case_sensitive ? item[field] : item[field].toLowerCase() : undefined
		const match = filter.exact ? item_val === value : item_val.includes(value)
		if (!match){
			return false;
		}
	}
	return true;
}
