import { query } from "../db";
import pg from 'pg';

export default function cleanUpExpiredAuthTokens(): Promise<Number> {
  return new Promise((resolve, reject) => {
    query(`DELETE FROM authtokens WHERE created < NOW() - INTERVAL '7 days' RETURNING *`, [], (error: any, results: pg.QueryResult) => {
      if (error) {
        reject(error);
        throw error;
      }
      resolve(results.rowCount);
    });
  })
}