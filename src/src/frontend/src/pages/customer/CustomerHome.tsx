import { Link } from '@tanstack/react-router';
import { useGetApprovedMerchants } from '../../hooks/useQueries';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Clock, MapPin, Loader2, Store } from 'lucide-react';
import { formatTime } from '../../utils/helpers';

export default function CustomerHome() {
  const { data: merchants, isLoading } = useGetApprovedMerchants();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="customer" />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-2">
            Fresh Non-Veg in Upleta
          </h1>
          <p className="text-lg text-muted-foreground">
            Choose from our trusted local merchants
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : merchants && merchants.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {merchants.map(([merchantId, profile]) => {
              const merchantIdStr = merchantId.toString();
              const openTime = formatTime(profile.openTime);
              const closeTime = formatTime(profile.closeTime);

              return (
                <Link
                  key={merchantIdStr}
                  to="/merchant/$merchantId"
                  params={{ merchantId: merchantIdStr }}
                  className="group"
                >
                  <Card className="h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] border-2 hover:border-primary/30">
                    <CardHeader className="pb-3">
                      <div className="flex items-start gap-3">
                        <div className="bg-primary/10 text-primary p-3 rounded-xl group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          <Store className="h-6 w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-xl font-display group-hover:text-primary transition-colors truncate">
                            {profile.shopName}
                          </CardTitle>
                          <Badge variant="secondary" className="mt-1.5">
                            Open Now
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <CardDescription className="line-clamp-2 text-sm">
                        {profile.description || 'Fresh quality products delivered daily'}
                      </CardDescription>

                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-primary" />
                          <span>{openTime} - {closeTime}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary" />
                          <span>Upleta</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Store className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Merchants Available</CardTitle>
              <CardDescription>
                Check back soon for fresh products from local merchants
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
