import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { XCircle } from 'lucide-react';

export default function PaymentFailurePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-destructive/5 to-destructive/10 p-4">
      <Card className="w-full max-w-md text-center shadow-lg">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 text-destructive p-4 rounded-full w-fit mb-4">
            <XCircle className="h-12 w-12" />
          </div>
          <CardTitle className="text-2xl font-display">Payment Failed</CardTitle>
          <CardDescription className="text-base">
            Your payment could not be processed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            There was an issue processing your payment. Your order has not been placed. Please try again or contact support if the problem persists.
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/checkout">
              <Button className="w-full" size="lg">
                Try Again
              </Button>
            </Link>
            <Link to="/">
              <Button variant="outline" className="w-full" size="lg">
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
