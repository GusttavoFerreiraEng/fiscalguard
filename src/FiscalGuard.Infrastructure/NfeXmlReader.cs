using System.Globalization;
using System.Xml;
using System.Xml.Linq;
using FiscalGuard.Application;

namespace FiscalGuard.Infrastructure;

public sealed class NfeXmlReader : IFiscalXmlReader
{
    private static readonly XNamespace Ns = "http://www.portalfiscal.inf.br/nfe";

    public NfeProducts Read(ReadOnlyMemory<byte> xml)
    {
        try
        {
            using var stream = new MemoryStream(xml.ToArray(), writable: false);
            var settings = new XmlReaderSettings
            {
                DtdProcessing = DtdProcessing.Prohibit,
                XmlResolver = null,
                MaxCharactersInDocument = xml.Length,
                IgnoreComments = true,
                IgnoreProcessingInstructions = true,
                IgnoreWhitespace = true
            };
            using (var reader = XmlReader.Create(stream, settings))
            {
                var nodeCount = 0;
                while (reader.Read())
                {
                    if (++nodeCount > 150_000)
                        throw new FiscalXmlException("O XML excede a quantidade de nós permitida.");

                    if (reader.Depth > 64)
                        throw new FiscalXmlException("O XML excede a profundidade permitida.");
                }
            }

            stream.Position = 0;
            using var xmlReader = XmlReader.Create(stream, settings);
            var root = XDocument.Load(xmlReader).Root!;

            var isProcessed = root.Name == Ns + "nfeProc";
            if (isProcessed)
            {
                if ((string?)root.Attribute("versao") != "4.00")
                    throw Unsupported();

                root = Required(root, "NFe");
            }

            if (root.Name != Ns + "NFe")
                throw Unsupported();

            var info = Required(root, "infNFe");
            if ((string?)info.Attribute("versao") != "4.00" || Leaf(Required(info, "ide"), "mod") != "55")
                throw Unsupported();

            var declared = Money(Required(Required(info, "total"), "ICMSTot"));
            var items = info.Elements(Ns + "det").ToArray();
            if (items.Length is < 1 or > 990)
                throw new FiscalXmlException("A NF-e deve conter de 1 a 990 itens.");

            var includedTotal = 0m;
            foreach (var item in items)
            {
                var product = Required(item, "prod");
                var value = Money(product);
                includedTotal += Leaf(product, "indTot") switch
                {
                    "0" => 0m,
                    "1" => value,
                    _ => throw new FiscalXmlException("O campo indTot deve ser 0 ou 1.")
                };
            }

            return new NfeProducts(declared, includedTotal, isProcessed);
        }
        catch (XmlException)
        {
            throw new FiscalXmlException("O arquivo precisa conter um XML bem formado, sem declarações DTD.");
        }
    }

    private static XElement Required(XElement parent, string name)
    {
        using var matches = parent.Elements(Ns + name).GetEnumerator();
        if (!matches.MoveNext())
            throw new FiscalXmlException($"Campo obrigatório ausente: {name}.");

        var element = matches.Current;
        if (matches.MoveNext())
            throw new FiscalXmlException($"Campo duplicado: {name}.");

        return element;
    }

    private static string Leaf(XElement parent, string name)
    {
        var element = Required(parent, name);
        if (element.HasElements)
            throw new FiscalXmlException($"Valor estrutural inválido no campo {name}.");

        return element.Value;
    }

    private static decimal Money(XElement parent)
    {
        var value = Leaf(parent, "vProd");
        var separator = value.IndexOf('.');
        if (separator is < 1 or > 13 || value.Length != separator + 3 ||
            !decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var amount))
            throw new FiscalXmlException("O campo vProd deve conter um valor não negativo com duas casas decimais.");

        return amount;
    }

    private static FiscalXmlException Unsupported() =>
        new("Envie uma NF-e 4.00, modelo 55, no leiaute NFe ou nfeProc.", unsupported: true);
}
