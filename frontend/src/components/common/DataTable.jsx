function DataTable({ columns, data, keyExtractor = (row) => row._id }) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3 px-4 text-xs font-semibold uppercase tracking-wider text-[#64748B] whitespace-nowrap ${
                    col.headerClassName || ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {data.map((row) => (
              <tr
                key={keyExtractor(row)}
                className="hover:bg-[#F8FAFC]/80 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-3.5 px-4 text-sm text-[#1F2937] align-middle ${
                      col.cellClassName || ''
                    }`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default DataTable
