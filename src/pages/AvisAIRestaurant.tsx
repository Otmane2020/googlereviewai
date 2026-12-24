import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  Clock,
  MessageSquare,
  TrendingUp,
  ChefHat,
  Utensils,
  ThumbsUp,
  Zap,
  ArrowRight
} from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Helmet } from "react-helmet";
import { FAQPageSchema, BreadcrumbSchema } from "@/components/StructuredData";

interface AvisAIRestaurantProps {
  canonicalSlug?: string;
  breadcrumbName?: string;
  pageTitle?: string;
  pageDescription?: string;
}

const AvisAIRestaurant = ({
  canonicalSlug = "avis-ai-restaurant",
  breadcrumbName = "Avis IA pour restaurants",
  pageTitle = "Avis Google IA pour restaurants – Réponses automatiques | Reviews AI",
  pageDescription = "Automatisez la gestion des avis Google de votre restaurant avec l'IA. Réponses personnalisées en moins de 2h, ton adapté à l'hôtellerie-restauration.",
}: AvisAIRestaurantProps = {}) => {
  const canonicalUrl = `https://reviewsai.store/${canonicalSlug}`;
  const benefits = [
    { icon: Clock, title: "Réponse en moins de 2h", description: "Vos clients reçoivent automatiquement une réponse personnalisée — même le soir et le week-end." },
    { icon: MessageSquare, title: "Ton adapté à l'hôtellerie-restauration", description: "L'IA comprend le vocabulaire culinaire et répond avec chaleur et professionnalisme." },
    { icon: TrendingUp, title: "+40% d'avis positifs", description: "Les clients satisfaits laissent plus d'avis quand ils voient que vous êtes réellement à l'écoute." },
    { icon: ThumbsUp, title: "Gestion intelligente des critiques", description: "Des réponses diplomates aux avis négatifs pour protéger votre réputation." }
  ];

  const useCases = [
    { type: "Gastronomique", example: "Merci infiniment pour ce retour formidable ! Notre chef sera ravi d'apprendre que le tartare de Saint-Jacques vous a conquis. Nous avons hâte de vous accueillir à nouveau pour découvrir notre nouvelle carte de saison." },
    { type: "Pizzeria", example: "Grazie mille ! 🍕 Ravis que nos pizzas au feu de bois vous aient plu. À très vite pour une nouvelle soirée gourmande !" },
    { type: "Brasserie", example: "Merci beaucoup pour votre avis ! Notre équipe est fière de servir une cuisine traditionnelle de qualité. On vous attend pour le prochain plat du jour !" }
  ];

  const stats = [
    { value: "2h", label: "Délai de réponse moyen" },
    { value: "98%", label: "Avis traités automatiquement" },
    { value: "+4.6", label: "Note client moyenne" },
    { value: "15min", label: "Économisées chaque jour" }
  ];

  const restaurantFaqs = [
    { question: "Comment automatiser les réponses aux avis Google de mon restaurant ?", answer: "Reviews AI se connecte à votre fiche Google Business Profile et utilise l'IA pour analyser chaque avis reçu. L'IA génère une réponse personnalisée adaptée à l'hôtellerie-restauration et la publie automatiquement en moins de 2 heures — soirs et week-ends compris." },
    { question: "L'IA comprend-elle le vocabulaire culinaire dans ses réponses ?", answer: "Oui. L'IA de Reviews AI est spécifiquement entraînée pour le secteur de l'hôtellerie-restauration. Elle comprend les termes culinaires, adapte son ton à votre type d'établissement (gastronomique, bistrot, pizzeria) et peut faire référence à des plats ou services précis mentionnés dans l'avis." },
    { question: "Comment l'IA gère-t-elle les avis négatifs d'un restaurant ?", answer: "Reviews AI génère des réponses diplomates et professionnelles aux avis négatifs. L'IA reconnaît le problème, présente des excuses sincères et propose une solution — tout en protégeant l'image de votre restaurant. Vous pouvez valider ou modifier la réponse avant publication si vous le souhaitez." },
    { question: "Quel impact les réponses aux avis ont-elles sur la note Google d'un restaurant ?", answer: "Les restaurants qui répondent systématiquement à leurs avis obtiennent en moyenne 40% d'avis positifs en plus. Des réponses rapides et personnalisées encouragent les clients satisfaits à partager leur expérience et rassurent les futurs clients qui lisent vos réponses." },
    { question: "Combien de temps un restaurateur gagne-t-il avec Reviews AI ?", answer: "En moyenne, les restaurateurs utilisant Reviews AI économisent 15 minutes par jour sur la gestion des avis. L'IA traite 98% des avis automatiquement pour que vous puissiez vous concentrer sur votre cuisine et votre service." }
  ];

  return (
    <>
      <FAQPageSchema faqs={restaurantFaqs} />
      <BreadcrumbSchema items={[
        { name: "Accueil", url: "https://reviewsai.store" },
        { name: breadcrumbName, url: canonicalUrl }
      ]} />
      <Helmet>
        <html lang="fr" />
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta name="keywords" content="avis google restaurant, réponse automatique avis, IA hôtellerie-restauration, réputation restaurant, GEO restaurant" />
        <link rel="canonical" href={canonicalUrl} />

        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="fr_FR" />

        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "Reviews AI pour restaurants",
            "applicationCategory": "BusinessApplication",
            "operatingSystem": "Web",
            "description": "Solution IA pour automatiser la gestion des avis Google des restaurants",
            "inLanguage": "fr",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "EUR", "description": "Gratuit pour le moment, sans carte bancaire" },
            "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.8", "ratingCount": "150" }
          })}
        </script>
      </Helmet>

      <div className="min-h-screen bg-background">
        <Header />

        <main className="pt-20">
          <section className="py-16 sm:py-24 bg-gradient-to-b from-orange-50 to-background dark:from-orange-950/20">
            <div className="container mx-auto px-4">
              <div className="max-w-4xl mx-auto text-center">
                <Badge className="mb-4 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300">
                  <ChefHat className="w-3 h-3 mr-1" />
                  Solution pour restaurants
                </Badge>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
                  Gérez vos avis Google{" "}
                  <span className="text-orange-500">automatiquement</span>
                </h1>

                <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                  Répondez à chaque avis client en moins de 2 heures avec des réponses personnalisées adaptées à l'hôtellerie-restauration. Gagnez du temps, fidélisez votre clientèle.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button size="lg" asChild className="bg-orange-500 hover:bg-orange-600">
                    <Link to="/auth">
                      Commencer
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link to="/auth">Commencer gratuitement</Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="py-12 border-y bg-muted/30">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-3xl sm:text-4xl font-bold text-orange-500 mb-1">{stat.value}</div>
                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 sm:py-24">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Pourquoi les restaurants choisissent Reviews AI</h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  Une solution pensée pour les professionnels de l'hôtellerie-restauration qui n'ont pas le temps de répondre manuellement à chaque avis.
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {benefits.map((benefit, index) => (
                  <Card key={index} className="border-orange-100 dark:border-orange-900/30">
                    <CardContent className="pt-6">
                      <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mb-4">
                        <benefit.icon className="w-6 h-6 text-orange-500" />
                      </div>
                      <h3 className="font-semibold mb-2">{benefit.title}</h3>
                      <p className="text-sm text-muted-foreground">{benefit.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 sm:py-24 bg-muted/30">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Exemples de réponses générées par l'IA</h2>
                <p className="text-muted-foreground">Des réponses adaptées à chaque type d'établissement</p>
              </div>

              <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                {useCases.map((useCase, index) => (
                  <Card key={index} className="bg-card">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Utensils className="w-4 h-4 text-orange-500" />
                        <span className="font-medium text-sm">{useCase.type}</span>
                      </div>
                      <div className="flex gap-1 mb-3">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground italic">"{useCase.example}"</p>
                      <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600">
                        <Zap className="w-3 h-3" />
                        Généré automatiquement
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 sm:py-24">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Comment ça marche</h2>
              </div>

              <div className="max-w-3xl mx-auto space-y-6">
                {[
                  { step: "1", title: "Connectez votre fiche Google", desc: "Liez votre fiche Google Business Profile en 2 clics" },
                  { step: "2", title: "L'IA analyse chaque avis", desc: "Comprend le contexte, le ton et les points clés mentionnés" },
                  { step: "3", title: "Réponse personnalisée générée", desc: "Adaptée à votre restaurant et au contenu de l'avis" },
                  { step: "4", title: "Publication automatique", desc: "La réponse est publiée directement sur Google" }
                ].map((item, index) => (
                  <div key={index} className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-orange-500 text-white flex items-center justify-center font-bold shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{item.title}</h3>
                      <p className="text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 sm:py-24 bg-orange-500 text-white">
            <div className="container mx-auto px-4 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Prêt à automatiser vos réponses ?</h2>
              <p className="text-orange-100 mb-8 max-w-xl mx-auto">
                Rejoignez les restaurateurs qui économisent 15 minutes par jour avec Reviews AI.
              </p>
              <Button size="lg" variant="secondary" asChild>
                <Link to="/auth">
                  Commencer
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default AvisAIRestaurant;
