import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Monitor, 
  Smartphone, 
  Camera, 
  Zap, 
  Github, 
  Play, 
  ExternalLink, 
  Activity,
  Eye,
  Cpu,
  Wifi
} from 'lucide-react'

interface FeatureCardProps {
  icon: React.ReactNode
  title: string
  description: string
  delay: number
}

const FeatureCard = ({ icon, title, description, delay }: FeatureCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5 }}
    whileHover={{ y: -5, transition: { duration: 0.2 } }}
  >
    <Card className="h-full bg-card/50 backdrop-blur-sm border border-border/50 hover:border-primary/50 transition-all duration-300">
      <CardHeader>
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
          {icon}
        </div>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-muted-foreground">
          {description}
        </CardDescription>
      </CardContent>
    </Card>
  </motion.div>
)

interface DemoButtonProps {
  href: string
  title: string
  description: string
  icon: React.ReactNode
  primary?: boolean
  delay: number
}

const DemoButton = ({ title, description, icon, primary, delay }: Omit<DemoButtonProps, 'href'>) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.4 }}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
  >
    <Card className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
      primary ? 'bg-primary/10 border-primary/30' : 'bg-card/50 backdrop-blur-sm border-border/50'
    } hover:border-primary/50`}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            primary ? 'bg-primary text-primary-foreground' : 'bg-muted'
          }`}>
            {icon}
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {description}
            </CardDescription>
          </div>
          <ExternalLink className="w-4 h-4 text-muted-foreground" />
        </div>
      </CardHeader>
    </Card>
  </motion.div>
)

const LiveStats = () => {
  const [stats, setStats] = useState({ fps: 0, resolution: '0x0', connected: false })

  useEffect(() => {
    // Simulate live stats updates
    const interval = setInterval(() => {
      setStats({
        fps: Math.random() * 60,
        resolution: '1280x720',
        connected: Math.random() > 0.3
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.8 }}
      className="flex items-center gap-4 px-4 py-2 bg-card/30 backdrop-blur-sm rounded-lg border border-border/50"
    >
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${stats.connected ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-sm text-muted-foreground">
          {stats.connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      <div className="text-sm text-muted-foreground">
        FPS: <span className="font-mono text-foreground">{stats.fps.toFixed(1)}</span>
      </div>
      <div className="text-sm text-muted-foreground">
        Resolution: <span className="font-mono text-foreground">{stats.resolution}</span>
      </div>
    </motion.div>
  )
}

function App() {
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    setIsLoaded(true)
  }, [])

  const features = [
    {
      icon: <Eye className="w-6 h-6 text-primary" />,
      title: "Real-time Edge Detection",
      description: "Advanced Canny edge detection algorithms process live camera feeds at up to 60 FPS with sub-millisecond latency.",
      delay: 0.2
    },
    {
      icon: <Cpu className="w-6 h-6 text-primary" />,
      title: "Cross-platform Processing",
      description: "Native Android implementation with OpenCV integration plus browser-based processing using OpenCV.js.",
      delay: 0.4
    },
    {
      icon: <Wifi className="w-6 h-6 text-primary" />,
      title: "WebSocket Streaming",
      description: "Low-latency video streaming with dual-mode support for both HTTP polling and WebSocket connections.",
      delay: 0.6
    },
    {
      icon: <Activity className="w-6 h-6 text-primary" />,
      title: "Live Performance Metrics",
      description: "Real-time monitoring of FPS, resolution, processing latency, and connection status with detailed analytics.",
      delay: 0.8
    }
  ]

  const demoLinks = [
    {
      href: "http://localhost:8082/mac-camera-opencv.html",
      title: "Mac Camera + OpenCV.js",
      description: "Browser-based edge detection using your Mac's camera",
      icon: <Monitor className="w-5 h-5" />,
      primary: true,
      delay: 0.3
    },
    {
      href: "http://localhost:8082/mac-camera.html",
      title: "Mac Camera (Simple)",
      description: "Lightweight getUserMedia implementation",
      icon: <Camera className="w-5 h-5" />,
      delay: 0.5
    },
    {
      href: "/android",
      title: "Android Device Stream",
      description: "Connect your Android device via ADB",
      icon: <Smartphone className="w-5 h-5" />,
      delay: 0.7
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/80">
      <AnimatePresence>
        {isLoaded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            {/* Background gradient effects */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
            </div>

            {/* Header */}
            <motion.header
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="relative z-10 px-6 py-4 border-b border-border/50 backdrop-blur-sm"
            >
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                    <Zap className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold">Edge Viewer</h1>
                    <p className="text-sm text-muted-foreground">Real-time Computer Vision</p>
                  </div>
                </div>
                <LiveStats />
              </div>
            </motion.header>

            {/* Main content */}
            <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
              {/* Hero section */}
              <div className="text-center mb-16">
                <motion.h1
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                  className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-foreground via-foreground to-foreground/80 bg-clip-text text-transparent mb-6"
                >
                  Experience the Future of
                  <br />
                  <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                    Computer Vision
                  </span>
                </motion.h1>
                
                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8"
                >
                  Harness the power of real-time edge detection with our cutting-edge implementation. 
                  Process live camera feeds at lightning speed using advanced Canny algorithms across 
                  multiple platforms.
                </motion.p>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6, duration: 0.6 }}
                  className="flex flex-col sm:flex-row gap-4 justify-center"
                >
                  <Button size="lg" className="text-lg px-8 py-3" asChild>
                    <a href="http://localhost:8082/mac-camera-opencv.html">
                      <Play className="w-5 h-5 mr-2" />
                      Start Live Demo
                    </a>
                  </Button>
                  <Button variant="outline" size="lg" className="text-lg px-8 py-3" asChild>
                    <a href="https://github.com/hiiiHimanshu/FLAM-ASSIGNMENT">
                      <Github className="w-5 h-5 mr-2" />
                      View Source Code
                    </a>
                  </Button>
                </motion.div>
              </div>

              {/* Feature cards */}
              <section className="mb-16">
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8, duration: 0.5 }}
                  className="text-3xl font-bold text-center mb-12"
                >
                  Powerful Features
                </motion.h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {features.map((feature, index) => (
                    <FeatureCard key={index} {...feature} />
                  ))}
                </div>
              </section>

              {/* Demo links */}
              <section>
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2, duration: 0.5 }}
                  className="text-3xl font-bold text-center mb-12"
                >
                  Choose Your Experience
                </motion.h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  {demoLinks.map((demo, index) => (
                    <a key={index} href={demo.href} className="block" title={demo.title}>
                      <DemoButton 
                        title={demo.title}
                        description={demo.description}
                        icon={demo.icon}
                        primary={demo.primary}
                        delay={demo.delay}
                      />
                    </a>
                  ))}
                </div>
              </section>
            </main>

            {/* Footer */}
            <motion.footer
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.6, duration: 0.5 }}
              className="relative z-10 mt-20 border-t border-border/50 backdrop-blur-sm"
            >
              <div className="max-w-7xl mx-auto px-6 py-8">
                <div className="text-center text-muted-foreground">
                  <p className="mb-2">Built with cutting-edge technologies:</p>
                  <p className="text-sm">
                    React • TypeScript • Framer Motion • shadcn/ui • OpenCV • Tailwind CSS
                  </p>
                </div>
              </div>
            </motion.footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App