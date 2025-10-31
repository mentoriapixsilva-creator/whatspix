import { useState } from 'react';
import { ShoppingCart, Star, Clock, Users, CheckCircle, ExternalLink, Zap, Shield, Award } from 'lucide-react';

export const LojaPage = () => {
  // Dados mock dos produtos da loja
  const products = [
    {
      id: 1,
      title: 'Funil de Vendas Completo',
      description: 'Funil profissional pronto para usar no WhatsApp Business com automação completa',
      price: 'R$ 197,00',
      originalPrice: 'R$ 397,00',
      discount: '50% OFF',
      badge: 'MAIS VENDIDO',
      badgeColor: 'bg-red-500',
      category: 'Funis',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Tenho interesse no Funil de Vendas Completo',
      features: [
        'Funil de captura de leads',
        'Automação de follow-up',
        'Relatórios de conversão',
        'Suporte 30 dias',
        'Bônus: Templates prontos'
      ],
      rating: 4.9,
      students: 347,
      image: '🚀',
      popular: true,
      deliveryTime: 'Entrega imediata'
    },
    {
      id: 2,
      title: 'BotPro - Automação WhatsApp',
      description: 'Bot inteligente para atendimento automatizado e vendas 24/7',
      price: 'R$ 297,00',
      originalPrice: 'R$ 597,00',
      discount: '50% OFF',
      badge: 'LANÇAMENTO',
      badgeColor: 'bg-green-500',
      category: 'Automação',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Quero conhecer o BotPro',
      features: [
        'Atendimento 24/7',
        'Integração com WhatsApp Business',
        'Personalização completa',
        'Analytics avançado',
        'Suporte prioritário'
      ],
      rating: 4.8,
      students: 189,
      image: '🤖',
      popular: false,
      deliveryTime: 'Setup em 24h'
    },
    {
      id: 3,
      title: 'Pacote de Templates Pro',
      description: 'Pacote com 500+ templates de mensagens testados e validados',
      price: 'R$ 97,00',
      originalPrice: 'R$ 197,00',
      discount: '51% OFF',
      badge: 'ECONOMIA',
      badgeColor: 'bg-blue-500',
      category: 'Templates',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Quero o Pacote de Templates Pro',
      features: [
        '500+ templates profissionais',
        'Atualizações mensais',
        'Uso comercial liberado',
        'Vídeos tutoriais',
        'Bônus: Guia de copywriting'
      ],
      rating: 4.7,
      students: 456,
      image: '📝',
      popular: false,
      deliveryTime: 'Entrega imediata'
    },
    {
      id: 4,
      title: 'Mentoria Personalizada',
      description: 'Acompanhamento individual para alavancar suas vendas no WhatsApp',
      price: 'R$ 997,00',
      originalPrice: 'R$ 1.997,00',
      discount: '50% OFF',
      badge: 'EXCLUSIVO',
      badgeColor: 'bg-purple-500',
      category: 'Mentoria',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Quero agendar uma mentoria',
      features: [
        '10 sessões individuais',
        'Plano de ação personalizado',
        'Acompanhamento 90 dias',
        'Acesso a todos os cursos',
        'Suporte direto com o Gil',
        'Garantia de resultados'
      ],
      rating: 5.0,
      students: 67,
      image: '👨‍🏫',
      popular: false,
      deliveryTime: 'Agendamento em 48h'
    },
    {
      id: 5,
      title: 'Kit Copywriting WhatsApp',
      description: 'Kit completo com técnicas e scripts para vender mais no WhatsApp',
      price: 'R$ 147,00',
      originalPrice: 'R$ 297,00',
      discount: '50% OFF',
      badge: 'POPULAR',
      badgeColor: 'bg-orange-500',
      category: 'Copywriting',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Quero o Kit Copywriting WhatsApp',
      features: [
        'Técnicas de persuasão',
        '100+ scripts prontos',
        'Psicologia de vendas',
        'Estudos de caso',
        'Bônus: Checklist de vendas'
      ],
      rating: 4.8,
      students: 234,
      image: '✍️',
      popular: false,
      deliveryTime: 'Entrega imediata'
    },
    {
      id: 6,
      title: 'Masterclass WhatsApp Business',
      description: 'Curso completo dominando todas as funcionalidades do WhatsApp Business',
      price: 'R$ 347,00',
      originalPrice: 'R$ 697,00',
      discount: '50% OFF',
      badge: 'COMPLETO',
      badgeColor: 'bg-indigo-500',
      category: 'Cursos',
      whatsappLink: 'https://wa.me/5511999999999?text=Olá! Quero a Masterclass WhatsApp Business',
      features: [
        '20+ aulas gravadas',
        'Acesso vitalício',
        'Certificado conclusão',
        'Comunidade exclusiva',
        'Bônus: E-books',
        'Suporte por 6 meses'
      ],
      rating: 4.9,
      students: 128,
      image: '🎓',
      popular: false,
      deliveryTime: 'Acesso imediato'
    }
  ];

  const categories = ['Todos', 'Funis', 'Automação', 'Templates', 'Mentoria', 'Copywriting', 'Cursos'];
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const filteredProducts = selectedCategory === 'Todos' 
    ? products 
    : products.filter(product => product.category === selectedCategory);

  const handlePurchase = (whatsappLink: string) => {
    window.open(whatsappLink, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart size={32} />
          <h2 className="text-3xl font-bold">Loja Oficial</h2>
        </div>
        <p className="text-white/90 text-lg">
          Ferramentas e soluções prontas para alavancar suas vendas no WhatsApp
        </p>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Filtrar por Categoria</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                selectedCategory === category
                  ? 'bg-[#25d366] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className={`bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition ${
              product.popular ? 'ring-2 ring-[#25d366]' : ''
            }`}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] p-6 relative">
              {product.badge && (
                <div className={`absolute top-4 right-4 ${product.badgeColor} text-white px-3 py-1 rounded-full text-xs font-bold`}>
                  {product.badge}
                </div>
              )}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center text-3xl">
                  {product.image}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white">{product.title}</h3>
                  <p className="text-white/80 text-sm">{product.category}</p>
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

              {/* Rating e Info */}
              <div className="flex items-center justify-between mb-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span className="font-medium">{product.rating}</span>
                  <span className="text-gray-500">({product.students})</span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap size={16} />
                  <span>{product.deliveryTime}</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-600 text-sm mb-4">{product.description}</p>

              {/* Features */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">O que você recebe:</h4>
                <div className="space-y-2">
                  {product.features.slice(0, 3).map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                  {product.features.length > 3 && (
                    <p className="text-xs text-gray-500">+{product.features.length - 3} itens</p>
                  )}
                </div>
              </div>

              {/* CTA Button */}
              <button
                onClick={() => handlePurchase(product.whatsappLink)}
                className="w-full bg-[#25d366] text-white py-3 rounded-lg font-bold hover:bg-[#1fbd59] transition flex items-center justify-center gap-2"
              >
                <ShoppingCart size={20} />
                Comprar no WhatsApp
                <ExternalLink size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Seção de Benefícios */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl p-8 text-white">
        <h3 className="text-2xl font-bold mb-6 text-center">Por que comprar na nossa loja?</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <Shield size={48} className="mx-auto mb-4" />
            <h4 className="font-bold text-lg mb-2">Compra Segura</h4>
            <p className="text-white/80 text-sm">Transação direta via WhatsApp, total segurança e transparência</p>
          </div>
          <div className="text-center">
            <Zap size={48} className="mx-auto mb-4" />
            <h4 className="font-bold text-lg mb-2">Entrega Imediata</h4>
            <p className="text-white/80 text-sm">Receba seu produto imediatamente após a confirmação do pagamento</p>
          </div>
          <div className="text-center">
            <Award size={48} className="mx-auto mb-4" />
            <h4 className="font-bold text-lg mb-2">Garantia de Satisfação</h4>
            <p className="text-white/80 text-sm">7 dias de garantia ou seu dinheiro de volta</p>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Dúvidas Frequentes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-bold text-gray-900 mb-2">Como funciona a compra?</h4>
            <p className="text-gray-600 text-sm">Clique em "Comprar no WhatsApp", você será direcionado para conversar com nossa equipe que irá te orientar.</p>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-2">Quais formas de pagamento?</h4>
            <p className="text-gray-600 text-sm">Aceitamos Pix, cartão de crédito, boleto e transferência bancária.</p>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-2">Tenho suporte após a compra?</h4>
            <p className="text-gray-600 text-sm">Sim! Todos os produtos incluem suporte conforme descrito nas características.</p>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-2">Como recebo o produto?</h4>
            <p className="text-gray-600 text-sm">Produtos digitais são entregues imediatamente. Mentorias são agendadas em até 48h.</p>
          </div>
        </div>
      </div>
    </div>
  );
};