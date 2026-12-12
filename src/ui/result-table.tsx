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
    <div className="mx-auto max-w-md content-center items-center rounded-lg bg-slate-500 p-4 text-white shadow-md">
      <h2 className="text-center text-2xl">{dictionary.result.title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-y-2">
          <tbody>
            {view.rows.map((row, index) => (
              <tr key={index}>
                <td className="px-4 py-1 text-left whitespace-nowrap sm:px-6">
                  {dictionary.patterns[row.type]}
                </td>
                <td className="px-4 py-1 text-center whitespace-nowrap sm:px-6">{row.faans}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-y-2 text-lg">
            <tr>
              <th scope="row" className="px-4 py-1 text-left whitespace-nowrap sm:px-6">
                {view.trick ? dictionary.result.lose : dictionary.result.totalFaans}
              </th>
              <td className="px-4 py-1 text-center font-bold whitespace-nowrap sm:px-6">
                {view.trick ? undefined : result.faans}
                {view.limit && <div className="text-sm">{dictionary.result.limitHand}</div>}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
