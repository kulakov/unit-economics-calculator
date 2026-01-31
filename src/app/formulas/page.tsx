export default function FormulasPage() {
  return (
    <main className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-6">Формулы калькулятора</h1>

        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-blue-600">Драйверы (входные параметры)</h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="border p-2 text-left">Параметр</th>
                <th className="border p-2 text-left">Описание</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="border p-2 font-mono">UA</td><td className="border p-2">Емкость канала (охват, impressions)</td></tr>
              <tr><td className="border p-2 font-mono">CPC</td><td className="border p-2">Cost Per Click — стоимость клика</td></tr>
              <tr><td className="border p-2 font-mono">CTR</td><td className="border p-2">Click-Through Rate — % кликов от показов</td></tr>
              <tr><td className="border p-2 font-mono">C1</td><td className="border p-2">Конверсия клик → лид (регистрация, заявка)</td></tr>
              <tr><td className="border p-2 font-mono">C2</td><td className="border p-2">Конверсия лид → покупка</td></tr>
              <tr><td className="border p-2 font-mono">AvP</td><td className="border p-2">Average Price — средний чек</td></tr>
              <tr><td className="border p-2 font-mono">CoGS</td><td className="border p-2">Cost of Goods Sold — себестоимость</td></tr>
              <tr className="bg-yellow-50"><td className="border p-2 font-mono font-bold">AP</td><td className="border p-2"><strong>Количество покупок в год</strong> (влияет на LTV!)</td></tr>
              <tr><td className="border p-2 font-mono">Fix</td><td className="border p-2">Постоянные затраты в год</td></tr>
            </tbody>
          </table>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-green-600">Воронка</h2>
          <div className="space-y-2 font-mono text-sm bg-gray-50 p-4 rounded">
            <p><span className="text-gray-500">Визиты</span> = UA × CTR</p>
            <p><span className="text-gray-500">Лиды</span> = Визиты × C1</p>
            <p><span className="text-gray-500">Клиенты</span> = Лиды × C2</p>
            <p><span className="text-gray-500">Сквозная CR</span> = C1 × C2</p>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-purple-600">Unit Economics</h2>
          <div className="space-y-2 font-mono text-sm bg-gray-50 p-4 rounded">
            <p><span className="text-gray-500">CPA</span> = CPC ÷ C1 ÷ C2</p>
            <p><span className="text-gray-500">Маржа</span> = AvP - CoGS</p>
            <p className="bg-yellow-100 p-1 rounded"><span className="text-gray-500">Годовая маржа</span> = Маржа × <strong>AP</strong> <span className="text-gray-400">(маржа с клиента за год)</span></p>
            <p><span className="text-gray-500">Окупаемость</span> = CPA ÷ Маржа <span className="text-gray-400">(на какой покупке)</span></p>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-red-600">LTV и P&L</h2>
          <div className="space-y-2 font-mono text-sm bg-gray-50 p-4 rounded">
            <p className="bg-yellow-100 p-1 rounded text-lg"><span className="text-gray-500">LTV</span> = Годовая маржа - CPA = (Маржа × <strong>AP</strong>) - CPA</p>
            <p><span className="text-gray-500">Доход от канала</span> = LTV × Клиенты</p>
            <p><span className="text-gray-500">Прибыль/год</span> = Доход от канала - Fix</p>
            <p><span className="text-gray-500">BE клиентов</span> = Fix ÷ LTV <span className="text-gray-400">(точка безубыточности)</span></p>
          </div>
        </section>

        <section className="mb-8 p-4 bg-blue-50 rounded">
          <h2 className="text-lg font-semibold mb-3">Почему AP так важен?</h2>
          <p className="mb-3">Пример: Маржа = 10€, CPA = 116€</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-100">
                <th className="border p-2">AP (покупок/год)</th>
                <th className="border p-2">Маржа × AP</th>
                <th className="border p-2">LTV</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr><td className="border p-2 text-center">4</td><td className="border p-2 text-center">40€</td><td className="border p-2 text-center text-red-600">-76€</td></tr>
              <tr><td className="border p-2 text-center">8</td><td className="border p-2 text-center">80€</td><td className="border p-2 text-center text-red-600">-36€</td></tr>
              <tr className="bg-green-50"><td className="border p-2 text-center font-bold">12</td><td className="border p-2 text-center">120€</td><td className="border p-2 text-center text-green-600">+4€</td></tr>
              <tr><td className="border p-2 text-center">24</td><td className="border p-2 text-center">240€</td><td className="border p-2 text-center text-green-600">+124€</td></tr>
            </tbody>
          </table>
          <p className="mt-3 text-sm text-gray-600">
            При AP=12 бизнес выходит в плюс. Увеличение частоты покупок — один из главных рычагов.
          </p>
        </section>

        <div className="text-center">
          <a href="/" className="text-blue-500 hover:underline">← Вернуться к калькулятору</a>
        </div>
      </div>
    </main>
  );
}
