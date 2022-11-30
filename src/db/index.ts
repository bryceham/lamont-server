import pg from "pg";

const pool = new pg.Pool();

export function query(text: string, params: Array<any>, callback: any) {
  return pool.query(text, params, callback);
}
