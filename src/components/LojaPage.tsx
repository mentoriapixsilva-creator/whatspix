import { ShoppingCart, Star, Clock, Users, CheckCircle } from 'lucide-react';

export const LojaPage = () => {
  const products = [
    {
      id: 1,
      title: 'Pacote Completo WhatsApp Marketing',
      description: 'Acesso vitalício a todos os cursos, templates e ferramentas',
      price: 'R$ 997,00',
      originalPrice: 'R$ 1.997,00',
      discount: '50% OFF',
      badge: 'MAIS VENDIDO',
      badgeColor: 'bg-red-500',
      features: [
        'Todos os cursos (8 módulos)',
        'Templates profissionais',
        'Suporte prioritário',
        'Atualizações gratuitas',
        'Comunidade exclusiva',
        'Certificado de conclusão'
      ],
      rating: 4.9,
      students: 2347,
      duration: 'Acesso vitalício',
      image: '🎯',
      popular: true,
    },
    {
      id: 2,
      title: 'Curso WhatsApp Business API',
      description: 'Domine a API oficial do WhatsApp para automação avançada',
      price: 'R$ 297,00',
      originalPrice: 'R$ 597,00',
      discount: '50% OFF',
      badge: 'LANÇAMENTO',
      badgeColor: 'bg-green-500',
      features: [
        'Acesso ao curso completo',
        'Projetos práticos',
        'Certificado',
        'Suporte por 6 meses',
        'Bônus exclusivos'
      ],
      rating: 4.8,
      students: 892,
      duration: '12 horas',
      image: '🚀',
      popular: false,
    },
    {
      id: 3,
      title: 'Kit de Templates Pro',
      description: 'Pacote com 500+ templates testados e validados',
      price: 'R$ 97,00',
      originalPrice: 'R$ 197,00',
      discount: '51% OFF',
      badge: 'ECONOMIA',
      badgeColor: 'bg-blue-500',
      features: [
        '500+ templates',
        'Atualizações mensais',
        'Uso comercial liberado',
        'Vídeos tutoriais',
        'Suporte básico'
      ],
      rating: 4.7,
      students: 1456,
      duration: 'Acesso vitalício',
      image: '📝',
      popular: false,
    },
    {
      id: 4,
      title: 'Mentoria Personalizada',
      description: 'Acompanhamento individual para acelerar seus resultados',
      price: 'R$ 1.497,00',
      originalPrice: 'R$ 2.997,00',
      discount: '50% OFF',
      badge: 'EXCLUSIVO',
      badgeColor: 'bg-purple-500',
      features: [
        '10 sessões individuais',
        'Plano de ação personalizado',
        'Acompanhamento 90 dias',
        'Acesso a todos os cursos',
        'Suporte direto com o professor',
        'Garantia de resultados'
      ],
      rating: 5.0,
      students: 127,
      duration: '3 meses',
      image: '👨‍🏫',
      popular: false,
    },
  ];

  const bonuses = [
    { title: 'Bônus 1', description: 'E-book: Guia Completo de WhatsApp Marketing', value: 'R$ 97,00' },
    { title: 'Bônus 2', description: 'Mini-curso: Copywriting para Vendas', value: 'R$ 147,00' },
    { title: 'Bônus 3', description: 'Toolkit: Scripts e Templates Prontos', value: 'R$ 197,00' },
    { title: 'Bônus 4', description: 'Acesso à Comunidade Exclusiva', value: 'R$ 297,00' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart size={32} />
          <h2 className="text-3xl font-bold">Loja Oficial</h2>
        </div>
        <p className="text-white/90 text-lg">
          Ferramentas e cursos para alavancar suas vendas no WhatsApp
        </p>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {products.map((product) => (
          <div key={product.id} className={`bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition ${product.popular ? 'ring-2 ring-[#25d366]' : ''}`}>
            {/* Header */}
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-6 relative">
              {product.badge && (
                <div className={`absolute top-4 right-4 ${product.badgeColor} text-white px-3 py-1 rounded-full text-xs font-bold`}>
                  {product.badge}
                </div>
              )}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center text-4xl">
                  {product.image}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white">{product.title}</h3>
                  <p className="text-white/80 text-sm">{product.description}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              {/* Price */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-3xl font-bold text-[#25d366]">{product.price}</span>
                  {product.originalPrice && (
                    <span className="text-lg text-gray-400 line-through">{product.originalPrice}</span>
                  )}
                </div>
                {product.discount && (
                  <div className="inline-flex items-center gap-1 bg-red-100 text-red-600 px-2 py-1 rounded text-sm font-medium">
                    <span>{product.discount}</span>
                  </div>
                )}
              </div>

              {/* Rating and Students */}
              <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span className="font-medium">{product.rating}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users size={16} />
                  <span>{product.students} alunos</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{product.duration}</span>
                </div>
              </div>

              {/* Features */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">O que você recebe:</h4>
                <div className="space-y-2">
                  {product.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA Button */}
              <button className="w-full bg-[#25d366] text-white py-3 rounded-lg font-bold hover:bg-[#1fbd59] transition flex items-center justify-center gap-2">
                <ShoppingCart size={20} />
                Comprar Agora
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bonuses Section */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl p-8 text-white">
        <h3 className="text-2xl font-bold mb-6 text-center">Bônus Exclusivos por Tempo Limitado</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {bonuses.map((bonus, index) => (
            <div key={index} className="bg-white/10 backdrop-blur rounded-lg p-4">
              <h4 className="font-bold text-lg mb-2">{bonus.title}</h4>
              <p className="text-sm text-white/90 mb-2">{bonus.description}</p>
              <p className="text-xl font-bold">{bonus.value}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-6">
          <p className="text-xl font-bold mb-2">Valor Total dos Bônus: R$ 738,00</p>
          <p className="text-sm text-white/80">GRÁTIS ao comprar qualquer produto!</p>
        </div>
      </div>

      {/* Guarantee */}
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={40} className="text-green-600" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Garantia de 7 Dias</h3>
        <p className="text-gray-600 mb-4 max-w-2xl mx-auto">
          Compre sem risco! Se você não ficar satisfeito com qualquer um de nossos produtos,
          devolvemos 100% do seu dinheiro nos primeiros 7 dias. Sem perguntas.
        </p>
        <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
          <CheckCircle size={16} className="text-green-500" />
          <span>Compra 100% Segura</span>
        </div>
      </div>
    </div>
  );
};
