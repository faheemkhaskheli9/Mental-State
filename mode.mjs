// Static and packaged builds are local-only even if an account query is supplied.
export function resolveMode(search,accountEnabled=false){
 return accountEnabled===true&&new URLSearchParams(search).get('mode')==='account'?'account':'local';
}
