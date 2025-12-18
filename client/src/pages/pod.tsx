import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Sparkles, Signal } from "lucide-react";

export default function PodPage() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh] p-4 md:p-8">
        <Card className="max-w-lg w-full border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardContent className="p-8 md:p-12 text-center space-y-6">
            <div className="flex justify-center gap-2">
              {[...Array(15)].map((_, i) => (
                <Signal 
                  key={i} 
                  className={`w-4 h-4 ${i < 5 ? 'text-primary' : i < 10 ? 'text-primary/60' : 'text-primary/30'}`}
                />
              ))}
            </div>
            
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-bold">
                <Sparkles className="w-4 h-4" />
                Coming Soon
              </div>
              
              <h1 className="text-3xl md:text-4xl font-heading font-bold text-red-600">
                Engagement Pods
              </h1>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3 text-red-600">
                <Users className="w-6 h-6 text-red-600" />
                <p className="text-lg font-bold">
                  Engage with <span className="font-bold text-red-600">like-minded</span> professionals
                </p>
              </div>
              
              <p className="text-red-600 max-w-md mx-auto font-bold">
                Join curated pods of trusted peers in your niche. Boost your reach through authentic engagement and build lasting professional relationships.
              </p>
            </div>
            
            <div className="pt-4 flex flex-wrap justify-center gap-2 text-xs font-bold">
              <span className="bg-red-100 text-red-700 px-2 py-1 rounded">Collaborative growth</span>
              <span className="bg-red-100 text-red-700 px-2 py-1 rounded">Mutual support</span>
              <span className="bg-red-100 text-red-700 px-2 py-1 rounded">Authentic engagement</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
