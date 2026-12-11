import type { ScoreResult } from '../scoring';
import type { Dictionary } from './dictionary';
import { describeResult } from './result';

interface ResultTableProps {
  readonly dictionary: Dictionary;
  readonly result: Extract<ScoreResult, { readonly ok: true }>;
}

export function ResultTable({ dictionary, result }: ResultTableProps) {
  const view = describeResult(result);
  return (
    <>
      <h2>{dictionary.result.title}</h2>
      <table>
        <tbody>
          {view.rows.map((row, index) => (
            <tr key={index}>
              <td>{dictionary.patterns[row.type]}</td>
              <td>{row.faans}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">
              {view.trick ? dictionary.result.lose : dictionary.result.totalFaans}
            </th>
            <td>
              {view.trick ? undefined : result.faans}
              {view.limit && <div>{dictionary.result.limitHand}</div>}
            </td>
          </tr>
        </tfoot>
      </table>
    </>
  );
}
